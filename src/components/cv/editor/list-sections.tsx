"use client"

import { emptyEducation, emptyExperience, formatDateRange, formatYearMonth, newId } from "@/lib/schema/cv"
import { BulletList } from "./bullet-list"
import { useEditor } from "./context"
import { DateRangeFields, MonthYearField } from "./date-fields"
import { EntryList } from "./entry-list"
import { TextField } from "./text-field"
import { useList } from "./use-list"

const joinFilled = (...parts: string[]) => parts.map((p) => p.trim()).filter(Boolean).join(", ")

export function ExperienceSection() {
  const { issue } = useEditor()
  const list = useList("experience")
  return (
    <EntryList
      items={list.items}
      noun="experience"
      summary={(e) => ({ title: joinFilled(e.title, e.company) || "Untitled role", detail: formatDateRange(e) })}
      onAdd={() => {
        const e = emptyExperience()
        list.add(e)
        return e.id
      }}
      onMove={list.move}
      onRemove={(id) => list.remove(id, "Experience")}
    >
      {(e, { autoFocus }) => (
        <>
          <TextField id={`exp-${e.id}-title`} label="Job title" autoFocus={autoFocus} value={e.title} onChange={(title) => list.patch(e.id, { title })} />
          <TextField id={`exp-${e.id}-company`} label="Company" value={e.company} onChange={(company) => list.patch(e.id, { company })} />
          <TextField id={`exp-${e.id}-location`} label="Location" value={e.location} onChange={(location) => list.patch(e.id, { location })} />
          <DateRangeFields
            id={`exp-${e.id}`}
            value={e}
            onChange={(patch) => list.patch(e.id, patch)}
            currentLabel="I currently work here"
            issue={(field) => issue(`experience.${e.id}.${field}`)}
          />
          <BulletList
            id={`exp-${e.id}-bullets`}
            label="Bullets"
            helper="What you did and achieved. One or two lines each, starting with a verb."
            items={e.bullets}
            setItems={(change) => list.patchWith(e.id, (x) => ({ bullets: change(x.bullets) }))}
            coach
          />
        </>
      )}
    </EntryList>
  )
}

export function EducationSection() {
  const { issue } = useEditor()
  const list = useList("education")
  return (
    <EntryList
      items={list.items}
      noun="education"
      summary={(e) => ({ title: joinFilled(e.degree, e.institution) || "Untitled education", detail: formatDateRange(e) })}
      onAdd={() => {
        const e = emptyEducation()
        list.add(e)
        return e.id
      }}
      onMove={list.move}
      onRemove={(id) => list.remove(id, "Education")}
    >
      {(e, { autoFocus }) => (
        <>
          <TextField id={`edu-${e.id}-institution`} label="School or university" autoFocus={autoFocus} value={e.institution} onChange={(institution) => list.patch(e.id, { institution })} />
          <TextField id={`edu-${e.id}-degree`} label="Degree or qualification" value={e.degree} onChange={(degree) => list.patch(e.id, { degree })} />
          <TextField id={`edu-${e.id}-field`} label="Field of study" value={e.field} onChange={(field) => list.patch(e.id, { field })} />
          <DateRangeFields
            id={`edu-${e.id}`}
            value={e}
            onChange={(patch) => list.patch(e.id, patch)}
            currentLabel="I currently study here"
            issue={(field) => issue(`education.${e.id}.${field}`)}
          />
          <BulletList
            id={`edu-${e.id}-details`}
            label="Details"
            helper="Optional: honours, thesis, relevant courses."
            items={e.details}
            setItems={(change) => list.patchWith(e.id, (x) => ({ details: change(x.details) }))}
          />
        </>
      )}
    </EntryList>
  )
}

export function SkillsSection() {
  const list = useList("skills")
  return (
    <EntryList
      items={list.items}
      noun="skill group"
      summary={(g) => {
        const count = g.items.filter((s) => s.trim()).length
        return { title: g.name.trim() || "Untitled group", detail: `${count} ${count === 1 ? "skill" : "skills"}` }
      }}
      onAdd={() => {
        const id = newId()
        list.add({ id, name: "", items: [] })
        return id
      }}
      onMove={list.move}
      onRemove={(id) => list.remove(id, "Skill group")}
    >
      {(g, { autoFocus }) => (
        <>
          <TextField id={`skills-${g.id}-name`} label="Group name" placeholder="Design tools" autoFocus={autoFocus} value={g.name} onChange={(name) => list.patch(g.id, { name })} />
          <div className="sm:col-span-2">
            <TextField
              id={`skills-${g.id}-items`}
              label="Skills"
              helper="Separate skills with commas."
              placeholder="Figma, Prototyping, User research"
              // Stored split but untrimmed, so typing spaces inside a skill name works; trimmed on export.
              value={g.items.join(",")}
              onChange={(value) => list.patch(g.id, { items: value === "" ? [] : value.split(",") })}
            />
          </div>
        </>
      )}
    </EntryList>
  )
}

export function CertificationsSection() {
  const list = useList("certifications")
  return (
    <EntryList
      items={list.items}
      noun="certification"
      summary={(c) => ({ title: c.name.trim() || "Untitled certification", detail: joinFilled(c.issuer, formatYearMonth(c.date)) })}
      onAdd={() => {
        const id = newId()
        list.add({ id, name: "", issuer: "", date: "" })
        return id
      }}
      onMove={list.move}
      onRemove={(id) => list.remove(id, "Certification")}
    >
      {(c, { autoFocus }) => (
        <>
          <TextField id={`cert-${c.id}-name`} label="Certification" autoFocus={autoFocus} value={c.name} onChange={(name) => list.patch(c.id, { name })} />
          <TextField id={`cert-${c.id}-issuer`} label="Issued by" value={c.issuer} onChange={(issuer) => list.patch(c.id, { issuer })} />
          <MonthYearField id={`cert-${c.id}-date`} label="Date" value={c.date} onChange={(date) => list.patch(c.id, { date })} />
        </>
      )}
    </EntryList>
  )
}

export function ProjectsSection() {
  const list = useList("projects")
  return (
    <EntryList
      items={list.items}
      noun="project"
      summary={(p) => ({ title: p.name.trim() || "Untitled project", detail: p.link.trim() || (p.repo ?? "").trim() })}
      onAdd={() => {
        const id = newId()
        list.add({ id, name: "", description: "", bullets: [], link: "", repo: "" })
        return id
      }}
      onMove={list.move}
      onRemove={(id) => list.remove(id, "Project")}
    >
      {(p, { autoFocus }) => (
        <>
          <div className="sm:col-span-2">
            <TextField id={`proj-${p.id}-name`} label="Project name" autoFocus={autoFocus} value={p.name} onChange={(name) => list.patch(p.id, { name })} />
          </div>
          <TextField
            id={`proj-${p.id}-link`}
            label="Live link"
            type="url"
            placeholder="your-project.com"
            helper="Optional. The website or app people can try."
            value={p.link}
            onChange={(link) => list.patch(p.id, { link })}
            issuePath={`projects.${p.id}.link`}
          />
          <TextField
            id={`proj-${p.id}-repo`}
            label="Code link"
            type="url"
            placeholder="github.com/your-name/project"
            helper="Optional. Where the source code is, for example GitHub."
            value={p.repo ?? ""}
            onChange={(repo) => list.patch(p.id, { repo })}
            issuePath={`projects.${p.id}.repo`}
          />
          <div className="sm:col-span-2">
            <TextField id={`proj-${p.id}-description`} label="Description" multiline value={p.description} onChange={(description) => list.patch(p.id, { description })} />
          </div>
          <BulletList
            id={`proj-${p.id}-bullets`}
            label="Bullets"
            items={p.bullets}
            setItems={(change) => list.patchWith(p.id, (x) => ({ bullets: change(x.bullets) }))}
            coach
          />
        </>
      )}
    </EntryList>
  )
}
