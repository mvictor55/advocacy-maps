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
   - Reports new testimony. Where `ISSUE_UPDATES=on` is set for the project (`functions/.env.<project>`; see `docs/issue-pages.md`), it also reports the bills that moved (`moves.ts`), news of followed sub-issues, followed bills that were replaced or attached, and bills taken out of a followed proposal. Bills are listed under the proposal or sub-issue the reader follows them through, and those that took the same step are listed together.

4. **cleanUpNotifications**:

   - Removes notifications from the users' userNotificationFeed collection that are older than 60 days.
   - Removes notifications from the notificationEvents collection that are older than 60 days.
   - Removes notifications from the emails collection that are older than 60 days.

5. **updateSubIssueFollowers** (`functions/src/subIssues`):

   - Runs each morning before the digests.
   - First (`updateProposalFollowers.ts`) moves a proposal's followers along with it: where its bills were replaced by others or attached to them, they follow those too, and get one notice (`movedOn`). Where a bill joined the proposal, they follow it and get no notice. Where AI or a person took a bill out, they follow both proposals and get one notice (`takenOut`).
   - Then adds newly placed bills to what a sub-issue's followers follow, moves them on to a new session, and tells them when a sub-issue is closed.
   - Then (`updateBillFollowers.ts`) moves the followers of single bills along with them. Nobody is told of one move twice.
   - Does nothing unless `ISSUE_UPDATES=on` is set for the project.
   - Last (`tellCarriedFollowers.ts`), and only with `OMNIBUS=on` too, tells followers of a proposal and of its sub-issues what happened to a bill that carries it beside others (type `carried`). Written under `carried-<court>-<carrier>-<event>`, so each event is told once. `notification.refs` has the matches it goes by: if a person rules one out, whoever got it gets one correction. The digest has them under "In Another Bill". See "Alerts" in `docs/omnibus.md`.

6. **tellCosignersOfEdits**:
   - Runs when published testimony is written. Gives each person who cosigned testimony on a bill one notification in their `userNotificationFeed` (type `cosignedEdit`) when its author publishes an edit, which `deliverNotifications` reports in their next digest under "Testimony You Co-Signed". Written under `cosignedEdit-<testimony>-<version>`, so an edit is told once.
   - Does nothing unless `BILL_COSIGNS=on` is set for the project. See section 9 of `docs/cosign-feature-spec.md`.
   - Under the same switch, `publishNotifications` always tells the author of testimony on a bill when someone cosigns it, whether or not they follow the bill (`isAuthorMatch`). They get one notice, which the digest reports once, under "Co-Signs of Your Testimony".

### What a committee did with a bill

A bill's followers are told when a committee changes it. The change is read from the lines the Legislature adds to the bill's history (`billChanges.ts`, `billNews.ts`), with the readings the issue pages use (`functions/src/shared/lineage.ts` and `outcome.ts`):

| Change      | What the history says                                                                                                                                                       | In the email                          |
| ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------- |
| `newNumber` | The bill is carried on by another number: "Accompanied a new draft, see H4746", "Accompanied S857", "New draft substituted, see S3116", "Reprinted, as amended, see S2619". | "Continues as H.4746", which opens it |
| `favorable` | "Bill reported favorably by committee…", "Committee recommended ought to pass…".                                                                                            | "Advanced by a committee"             |
| `adverse`   | "Bill reported adversely by committee", "Committee recommended ought NOT to pass…".                                                                                         | "A committee recommended against it"  |
| `study`     | "Accompanied a study order, see H4678", as the bill's latest line. Also a bill sent on to a number that MAPLE has as a study order.                                         | "Sent to study"                       |

- **Where it goes.** On the `bill` notification each follower already gets, as `billChange`. The site's card then says it in a sentence, and links to the new number; the digest puts it under "What Moved".
- **A bill of this session that went into another** (`newNumber`) is left to the morning job above, so its followers get one notice and not two. In an earlier session, which the job does not read, they get the change here.
- **When the proposal goes on.** A bill sent to study or recommended against can have a companion that was not. The notice then names it, as `aliveAs`: "The proposal is still alive under another number: S.1999", and in the email "Still alive as S.1999".
- **When other lines come with it.** The notification quotes the last line added. Where the committee's line is not the last, followers get one notification for each, so the news is not lost behind a formality. The digest likewise gives a bill's latest step and what a committee did with it before that.
- **Nothing old.** Only lines added to a history MAPLE already had are read, and none dated more than 30 days ago.
- **The switch** is `ISSUE_UPDATES` (`issueUpdatesEnabled` in `functions/src/environment.ts`). Off, a follower gets the last line alone, as before.

People who testify on a bill follow its proposal by a box on the last step of testifying (`components/publish/FollowOnTestify.tsx`, the website's `followOnTestify` flag), so this is how they hear of it too. They have no separate alert.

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
