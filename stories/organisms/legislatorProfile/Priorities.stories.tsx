import { Meta, StoryObj } from "@storybook/react"
import {
  PrioritiesForm,
  PrioritiesView
} from "components/LegislatorProfile/TabComponents/PrioritiesTab"

const meta: Meta<typeof PrioritiesView> = {
  title: "Organisms/Legislator Profile/Priorities",
  component: PrioritiesView
}

export default meta

type Story = StoryObj<typeof PrioritiesView>

const words =
  "Every family in the district should be able to afford to stay here."

const three = [
  {
    icon: "housing",
    name: "Lower housing costs",
    text: "Allow more homes near transit and fund first-time buyer help."
  },
  {
    icon: "education",
    name: "",
    text: "Repair aging school buildings across the district."
  },
  {
    icon: "",
    name: "Year-round ferry service",
    text: "Keep the harbor ferry running through the winter."
  }
]

const five = [
  ...three,
  {
    icon: "energy",
    name: "Heating bills",
    text: "Cap winter rate increases for low-income households."
  },
  {
    icon: "labor",
    name: "Fair scheduling",
    text: "Two weeks' notice of shifts for hourly workers."
  }
]

/** A visitor on a page the office hasn't claimed. */
export const VisitorUnclaimed: Story = {
  args: { words: "", priorities: [], viewer: "unclaimed", title: "Rep. Rowe" }
}

/** A visitor on a claimed page with nothing added yet. */
export const VisitorNothingYet: Story = {
  args: { words: "", priorities: [], viewer: "visitor", title: "Rep. Rowe" }
}

export const VisitorThreePriorities: Story = {
  args: { words, priorities: three, viewer: "visitor", title: "Rep. Rowe" }
}

export const VisitorFivePriorities: Story = {
  args: { words, priorities: five, viewer: "visitor", title: "Rep. Rowe" }
}

/** The legislator on their own page, before adding anything. */
export const LegislatorNothingYet: Story = {
  args: { words: "", priorities: [], viewer: "owner", title: "Rep. Rowe" }
}

/** The legislator on their own page, with an Edit button. */
export const LegislatorWithPriorities: Story = {
  args: { words, priorities: three, viewer: "owner", title: "Rep. Rowe" }
}

/** The form the legislator fills in: three priorities to start, five at most. */
export const LegislatorEditing: StoryObj<typeof PrioritiesForm> = {
  render: args => <PrioritiesForm {...args} />,
  args: {
    words,
    priorities: three,
    onSave: async () => {},
    onCancel: () => {}
  }
}
