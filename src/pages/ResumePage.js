// One semantic resume view serves the website, Mac window and game room.
// Professional facts and contact details come from shared data files.
import { useState } from "react";
import useCareer from "../hooks/useCareer";
import { links } from "../data/links";
import { Container } from "react-bootstrap";
import {
  profile,
  skillExamples,
  education,
  achievements,
  interests,
} from "../data/resume";
import "../ResumePage.css";

function SkillExamples() {
  const [selected, setSelected] = useState(null);
  const examples = skillExamples.get(selected);
  return (
    <section className="resume-section" aria-labelledby="resume-skills-title">
      <h2 id="resume-skills-title">Core Skills</h2>
      <p>Choose a skill to see where I used it.</p>
      <ul className="resume-skill-list">
        {Array.from(skillExamples.keys(), (skill) => (
          <li key={skill}>
            <button
              type="button"
              aria-pressed={skill === selected}
              aria-controls="resume-examples"
              onClick={() => setSelected(selected === skill ? null : skill)}
            >
              {skill}
            </button>
          </li>
        ))}
      </ul>
      <div id="resume-examples" aria-live="polite" aria-atomic="true">
        {examples && (
          <div className="resume-evidence">
            <h3>{selected} in practice</h3>
            {examples.map(({ employer, text }) => (
              <p key={text}>
                <strong>{employer}</strong> — {text}
              </p>
            ))}
          </div>
        )}
      </div>
      <p className="resume-additional">
        Other tools and skills include {profile.additionalSkills}.
      </p>
    </section>
  );
}

export default function ResumePage() {
  const { headline, experience } = useCareer();
  return (
    <section className="resume" id="resume" aria-label="Masyn Nay resume">
      <Container>
        <header className="header-section mb-4">
          <span className="resume-edition">PROFESSIONAL RÉSUMÉ</span>
          <h1>{profile.name}</h1>
          <p className="resume-headline">{headline}</p>
          <p className="resume-contact-line">
            <span>{profile.location}</span>
            <a href="tel:+18019413063">{profile.phone}</a>
            <a href={`mailto:${profile.email}`}>{profile.email}</a>
          </p>
          <div className="resume-profile-links">
            <a className="resume-download" href={profile.pdf} download>
              Download résumé (PDF)
            </a>
            <a href={links.website}>Website ↗</a>
            <a href={links.github}>GitHub ↗</a>
            <a href={links.linkedin}>LinkedIn ↗</a>
          </div>
        </header>
        <section
          className="resume-section"
          aria-labelledby="resume-summary-title"
        >
          <h2 id="resume-summary-title">Summary</h2>
          <p>{profile.summary}</p>
        </section>
        <SkillExamples />
        <section
          className="resume-section"
          aria-labelledby="resume-experience-title"
        >
          <h2 id="resume-experience-title">Professional Experience</h2>
          {experience.map((job) => (
            <article key={job.employer} className="experience-entry">
              <div className="resume-job-heading">
                <div>
                  <h3>{job.employer}</h3>
                  <p className="resume-job-title">{job.title}</p>
                </div>
                <div className="resume-job-meta">
                  {job.location && <p>{job.location}</p>}
                  <p>{job.dates}</p>
                </div>
              </div>
              {job.bullets.length > 0 && (
                <ul>
                  {job.bullets.map(({ text }) => (
                    <li key={text}>{text}</li>
                  ))}
                </ul>
              )}
            </article>
          ))}
        </section>
        <section
          className="resume-section"
          aria-labelledby="resume-education-title"
        >
          <h2 id="resume-education-title">Education & Certifications</h2>
          {education.map((item) => (
            <article className="education-entry" key={item.title}>
              <h3>{item.title}</h3>
              <p>
                {item.institution} · {item.year}
                {item.detail ? ` · ${item.detail}` : ""}
              </p>
            </article>
          ))}
        </section>
        <section
          className="resume-section"
          aria-labelledby="resume-achievements-title"
        >
          <h2 id="resume-achievements-title">Key Achievements</h2>
          <div className="resume-feature-grid">
            {achievements.map((item) => (
              <article key={item.title}>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </article>
            ))}
          </div>
        </section>
        <section
          className="resume-section"
          aria-labelledby="resume-interests-title"
        >
          <h2 id="resume-interests-title">Interests</h2>
          <div className="resume-feature-grid">
            {interests.map((item) => (
              <article key={item.title}>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </article>
            ))}
          </div>
        </section>
      </Container>
    </section>
  );
}
