# Notification Functions Documentation

## Overview

The notification feature is responsible for sending notifications to users based on their subscribed topics. This is achieved through a series of cloud functions written in TypeScript and deployed to Firebase Cloud Functions. These functions are triggered by events in the database and operate on a publication schedule.

## Features

- **Topic-Based Notifications**: Users receive notifications based on topics they are subscribed to.
  - Each user has a list of topics created when subscribing to a Bill, User, or Organization.
  - Topics can be categorized as either Bill Topics or Organization Topics:
    - `bill-[courtId]-[billId]`: Triggers when a subscribed Bill has a history update or when testimony is posted on the Bill.
    - `testimony-[userId]`: Triggers when a subscribed User or Organization posts testimony.
- **Notification Events**
  - A BillHistoryNotificationEvent is created when a subscribed Bill has an updated history
  - A TestimonySubmissionNotificationEvent is created when a subscribed Bill has testimony published and when a Organization/User publishes testimony
- **Event Triggers**: Functions are triggered based on changes in the `notificationEvents` collection

## Architecture

### Notification Events

A user could be subscribed to a given topic, and receive a notification of a bill or profile (such as an organization) that fall under that topic have an event.

Example event regarding a bill history update:
![example-bill-notification-event](/functions/src/notifications/images/example-bill-notification-event.png)

Example event regarding an testimony:
![example-testimony-notification-event](/functions/src/notifications/images/example-testimony-notification-event.png)

### Cloud Functions

The following cloud functions are involved in the notification process:

1. **populateBillHistoryNotifictionEvents** and **populateTestimonySubmissionNotificationEvents**:

   - Creates/Updates a notificationEvent document when:
     - A Bill is created or updated, if the history is updated, it will update the notificationEvent history and not create a new one.
     - Testimony is published or updated, if the testimony content is updated, it will update the notificationEvent testimony content an not create a new one.

2. **publishNotifications**:

   - Creates a notification document from an notification event.
   - Populates the user's `userNotificationFeed` collection with a notification document.
   - Populates the newsfeed.

   For example, here is a notification document in a given user's feed:

![example-bill-history-update-notification](/functions/src/notifications/images/example-bill-history-update-notification.png)

- There are two key fields to differentiate whether a notification came from following a bill or following a user/organization:
  - `isBillMatch` and `isUserMatch` indicate the source of the notification.
    - For example, if a user follows both a bill and an organization, and the organization posts testimony to that same bill, both `isBillMatch` and `isUserMatch` will be true.
    - If a user follows only the bill and not the organization, `isBillMatch` will be true and `isUserMatch` will be false, and vice versa.

3. **deliverNotifications**:

   - Sends notifications to users who have a `notificationFrequency` of 'daily' and whose `nextDigestAt` is less than or equal to the current time.
   - Populates the `emails` collection with a notification document.
   - Prefixes digest subjects with `DEV: ` outside the production Firebase project.
   - Reports new testimony. Where `ISSUE_UPDATES=on` is set for the project (`functions/.env.<project>`; see `docs/issue-pages.md`), it also reports the bills that moved (`moves.ts`), news of followed sub-issues, and the new bill numbers that followed proposals and hearings moved to. Bills are listed under the proposal, hearing or sub-issue the reader follows them through, and those that took the same step are listed together.

4. **cleanUpNotifications**:

   - Removes notifications from the users' userNotificationFeed collection that are older than 60 days.
   - Removes notifications from the notificationEvents collection that are older than 60 days.
   - Removes notifications from the emails collection that are older than 60 days.

5. **updateSubIssueFollowers** (`functions/src/subIssues`):

   - Runs each morning before the digests. Adds newly placed bills to what a sub-issue's followers follow, moves followers of a hearing to its sub-issue in a new session, and tells followers when a sub-issue is closed.
   - Then (`updateProposalFollowers.ts`) follows, for the followers of a proposal or a hearing, the new bill numbers it moved to, and tells them once.
   - Does nothing unless `ISSUE_UPDATES=on` is set for the project.

6. **alertTestifiersOfBillChanges**:

   - Runs when a bill is written. Tells each person with published testimony on the bill when a committee changes it, with one notification in their `userNotificationFeed` (type `billChange`), which `deliverNotifications` reports in their next digest under "Bills You Testified On".
   - Does nothing unless `BILL_CHANGE_ALERTS=on` is set for the project. See [Alerts for people who testified](#alerts-for-people-who-testified) below.

7. **tellCosignersOfEdits**:
   - Runs when published testimony is written. Gives each person who cosigned testimony on a bill one notification in their `userNotificationFeed` (type `cosignedEdit`) when its author publishes an edit, which `deliverNotifications` reports in their next digest under "Testimony You Co-Signed". Written under `cosignedEdit-<testimony>-<version>`, so an edit is told once.
   - Does nothing unless `BILL_COSIGNS=on` is set for the project. See section 9 of `docs/cosign-feature-spec.md`.

### Alerts for people who testified

A person who published testimony on a bill is told when a committee changes it. The change is read from the lines the Legislature adds to the bill's history (`billChanges.ts`), with the readings the issue pages use (`functions/src/shared/lineage.ts` and `outcome.ts`):

| Change      | What the history says                                                                                                                                                       |
| ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `newNumber` | The bill is carried on by another number: "Accompanied a new draft, see H4746", "Accompanied S857", "New draft substituted, see S3116", "Reprinted, as amended, see S2619". |
| `favorable` | "Bill reported favorably by committee…", "Committee recommended ought to pass…".                                                                                            |
| `adverse`   | "Bill reported adversely by committee", "Committee recommended ought NOT to pass…".                                                                                         |
| `study`     | "Accompanied a study order, see H4678", as the bill's latest line. Also a bill sent on to a number that MAPLE has as a study order.                                         |

Any other line is no change. Where one write adds several, the alert is for the first kind in the table's order.

- **Who is told.** Everyone with published testimony on the bill itself (a cosign counts; testimony on a ballot question or a committee of conference does not), once each. Someone who follows the bill is left out, because they get its news as a follower.
- **Once.** Each alert is written under the name `billChange-<court>-<bill>-<change>`, where the change is the new number or the kind of report and its day, so a second write of the same news creates nothing.
- **Nothing from before the switch was on.** Only lines added to a history that MAPLE already had are read. A bill read for the first time, a history that comes back after a day it could not be read (it is written empty that day), a line that was only reworded, and a line dated more than 30 days ago all tell nobody anything.
- **Notification settings.** The alert shows in the person's notifications on the site. Email goes only through the digest, so someone with emails off gets none, and everyone else gets it at their own frequency.

The switch is `BILL_CHANGE_ALERTS` (`billChangeAlertsEnabled` in `functions/src/environment.ts`), set per project in `functions/.env.<project>`: `on` for development and the local emulators, `off` for production. With any value but `on` the function reads and writes nothing and the digest does not ask for these notifications.

**To turn it on:** change `BILL_CHANGE_ALERTS=off` to `BILL_CHANGE_ALERTS=on` in `functions/.env.digital-testimony-prod`, and merge that. It takes effect with the next production release. Turn `ISSUE_UPDATES` on at the same time or before: it is what sends a bill's news by email to the people who follow the bill, who are left out of these alerts.

### Database Collections

- `activeTopicSubscriptions`: Stores the active topic subscriptions for users.
- `emails`: Stores the notification mails sent to users.
- `notificationEvents`: Stores the events that trigger notifications.
- `userNotificationFeed`: Stores the notifications for each user

### Query Logic

Queries the `subscriptions` collection for users that have a `notificationFrequency` of 'daily' and whose `nextDigestAt` is less than or equal to the current time.

## Testing

To test these functions in a container environment, use the following command:

```bash
yarn firebase-admin -e local run-script <name-of-script>
```

or to test the notifications as a whole

```bash
yarn test:integration notifications.test.ts
```

## Future Considerations

- `publishNotifications` currently listens to the `notificationEvents` collection but could be extended to include other collections.
- Formatting of fields may need to be changed if scraping of hearings is included.

## References

- [GitHub Issue for Notifications](https://github.com/codeforboston/maple/issues/952)
