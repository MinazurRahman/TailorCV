// The landing hero's proof (design.md 7): a still of the real review screen, built in HTML with the
// app's own tokens. Decorative for screen readers; the hero text says the same thing in words.

export function WorkspaceIllustration() {
  return (
    <div aria-hidden className="grid items-start gap-3 sm:grid-cols-[1fr_1.1fr]">
      <div className="flex flex-col gap-2 rounded-panel border border-line bg-surface p-3 text-small">
        <p className="font-medium text-ink-muted">Experience › bullet 1</p>
        <div className="grid grid-cols-2 gap-2 text-ink">
          <div>
            <p className="text-tag text-ink-muted">Before</p>
            <p>
              <del className="rounded-[2px] bg-danger-soft decoration-danger">Worked with engineering on the</del> onboarding redesign
              <del className="rounded-[2px] bg-danger-soft decoration-danger">, which cut</del> first-week drop-off
            </p>
          </div>
          <div>
            <p className="text-tag text-ink-muted">After</p>
            <p>
              <ins className="rounded-[2px] bg-success-soft underline decoration-success">Redesigned</ins> onboarding{" "}
              <ins className="rounded-[2px] bg-success-soft underline decoration-success">with engineering, cutting</ins> first-week drop-off
            </p>
          </div>
        </div>
        <p className="text-ink-muted">Suggested rewrite. Check it matches your real experience.</p>
        <div className="flex gap-2">
          <span className="inline-flex h-7 items-center rounded-control border border-line-strong bg-surface px-2.5 font-medium text-ink">
            Accept change
          </span>
          <span className="inline-flex h-7 items-center px-2 text-ink">Edit</span>
          <span className="inline-flex h-7 items-center px-2 text-ink">Reject</span>
        </div>
      </div>
      <div className="rounded-paper bg-paper px-5 py-4 font-paper text-[10px] leading-[1.35] text-paper-ink shadow-paper">
        <p className="text-[13px] font-bold">Jane Doe</p>
        <p>jane@example.com | Leeds, UK</p>
        <p className="mt-2 border-b border-paper-ink pb-px text-[11px] font-bold">Experience</p>
        <p className="mt-1 font-bold">Product designer, Acme Ltd</p>
        <p>Mar 2021 – Present</p>
        <ul className="list-disc pl-4">
          <li>
            Redesigned onboarding with engineering, cutting first-week <mark className="bg-mark text-paper-ink">drop-off</mark>
          </li>
          <li>
            Ran weekly <mark className="bg-mark text-paper-ink">user research</mark> sessions
          </li>
          <li>
            Built a <mark className="bg-mark text-paper-ink">Figma</mark> component library
          </li>
        </ul>
        <p className="mt-2 border-b border-paper-ink pb-px text-[11px] font-bold">Skills</p>
        <p>
          <mark className="bg-mark text-paper-ink">Figma</mark>, <mark className="bg-mark text-paper-ink">Prototyping</mark>, Sketch
        </p>
      </div>
    </div>
  )
}
