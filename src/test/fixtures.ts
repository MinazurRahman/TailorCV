import { emptyCv, emptyEducation, emptyExperience, type Cv } from "@/lib/schema/cv"

/** A complete CV used by export tests. */
export function fullCv(): Cv {
  const cv = emptyCv("Main CV", "2026-12-19T10:00:00.000Z")
  cv.basics = {
    name: "Jane  Doe",
    headline: "Senior product designer",
    email: "jane@example.com",
    phone: "+44 7700 900123",
    location: "Leeds, UK",
    links: [{ id: "l1", label: "LinkedIn", url: "https://linkedin.com/in/jane/" }],
  }
  cv.summary = "Designer with eight years of experience."
  cv.experience = [
    {
      ...emptyExperience(),
      title: "Product designer",
      company: "Acme Ltd",
      location: "Leeds",
      start: "2021-03",
      current: true,
      bullets: [
        { id: "b1", text: "Led the onboarding redesign" },
        { id: "b2", text: "  " },
        { id: "b3", text: "Ran weekly user research" },
      ],
    },
    { ...emptyExperience(), title: "Junior designer", company: "Beta Co", start: "2018-01", end: "2021-02" },
  ]
  cv.education = [{ ...emptyEducation(), institution: "University of Leeds", degree: "BA", field: "Graphic design", start: "2014-09", end: "2017-06" }]
  cv.skills = [{ id: "s1", name: "Design tools", items: ["Figma", " Prototyping", ""] }]
  cv.certifications = [{ id: "c1", name: "Google UX Design", issuer: "Coursera", date: "2020-05" }]
  return cv
}

/** A real 8×8 JPEG made by a browser canvas, the same way `preparePhoto` makes one. */
export const TINY_JPEG =
  "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/4gHYSUNDX1BST0ZJTEUAAQEAAAHIAAAAAAQwAABtbnRyUkdCIFhZWiAH4AABAAEAAAAAAABhY3NwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQAA9tYAAQAAAADTLQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAlkZXNjAAAA8AAAACRyWFlaAAABFAAAABRnWFlaAAABKAAAABRiWFlaAAABPAAAABR3dHB0AAABUAAAABRyVFJDAAABZAAAAChnVFJDAAABZAAAAChiVFJDAAABZAAAAChjcHJ0AAABjAAAADxtbHVjAAAAAAAAAAEAAAAMZW5VUwAAAAgAAAAcAHMAUgBHAEJYWVogAAAAAAAAb6IAADj1AAADkFhZWiAAAAAAAABimQAAt4UAABjaWFlaIAAAAAAAACSgAAAPhAAAts9YWVogAAAAAAAA9tYAAQAAAADTLXBhcmEAAAAAAAQAAAACZmYAAPKnAAANWQAAE9AAAApbAAAAAAAAAABtbHVjAAAAAAAAAAEAAAAMZW5VUwAAACAAAAAcAEcAbwBvAGcAbABlACAASQBuAGMALgAgADIAMAAxADb/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAAIAAgDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAX/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAABQb/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwCEApgr/9k="
