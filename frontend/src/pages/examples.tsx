export const examples = [
  {
    ...{
      name: 'plan',
      title: 'Plan',
      copy: 'Put the next task in the right place in your backlog.',
      go: 'Add to backlog',
      back: 'Reset backlog',
      result: 'Build the sign-in page is now second in the backlog.',
    },
    icon: (
      <svg viewBox="0 0 24 24">
        <path d="M12 5v14M5 12h14" />
      </svg>
    ),
    body: (
      <div className="queue">
        <div className="issue">
          <i className="handle"></i>
          <i className="bullet mint"></i>Map the user flow
        </div>
        <div className="issue highlight">
          <i className="handle"></i>
          <i className="bullet"></i>Build the sign-in page
        </div>
        <div className="issue">
          <i className="handle"></i>
          <i className="bullet lilac"></i>Review the prototype
        </div>
      </div>
    ),
  },
  {
    ...{
      name: 'organize',
      title: 'Organize',
      copy: 'Break a Challenge into smaller tasks called Quests.',
      go: 'Show Quests',
      back: 'Hide Quests',
      result: 'Two Quests revealed. Validate email and Show password strength.',
    },
    icon: (
      <svg viewBox="0 0 24 24">
        <path d="M5 4v12q0 3 3 3h10M5 8h13" />
        <circle cx="19" cy="8" r="2" />
        <circle cx="19" cy="19" r="2" />
      </svg>
    ),
    body: (
      <div className="tree">
        <div className="issue highlight">
          <svg viewBox="0 0 24 24">
            <path d="m9 6 6 6-6 6" />
          </svg>
          Build the sign-in page <b>2</b>
        </div>
        <div className="children">
          <div className="issue">
            <i className="bullet"></i>Validate email
          </div>
          <div className="issue">
            <i className="bullet"></i>Show password strength
          </div>
        </div>
      </div>
    ),
  },
  {
    ...{
      name: 'deliver',
      title: 'Deliver',
      copy: 'Move the finished task to Done on the sprint board.',
      go: 'Move to Done',
      back: 'Move back',
      result: 'SH-129 moved to Done.',
    },
    icon: (
      <svg viewBox="0 0 24 24">
        <path d="M4 12h16m-7-7 7 7-7 7" />
      </svg>
    ),
    body: (
      <div className="board">
        <div className="lane">
          <span>
            <i></i>In Progress
          </span>
          <div className="ghost"></div>
        </div>
        <div className="lane">
          <span>
            <i></i>Done
          </span>
          <div className="ghost"></div>
        </div>
        <div className="moving">
          <div>
            SH-129
            <svg viewBox="0 0 24 24">
              <path d="m5 12 5 5L20 7" />
            </svg>
          </div>
          Build the sign-in page
        </div>
      </div>
    ),
  },
]
