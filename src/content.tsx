import Messages from "./Messages";
import { createContext, useContext, useState } from "react";
import { ArrowUpRight, Download, ArrowLeft, ChevronDown } from "lucide-react";
import data from "../resume.json";
export const Profile = createContext(data);
export type Section = "Projects" | "About" | "Contact" | "Skills" | "Safari";
export function Links() {
  const { links } = useContext(Profile);
  return (
    <div className="links">
      {Object.entries(links).map(([key, url]) => (
        <a key={key} href={url} target="_blank" rel="noreferrer">
          {key === "github" ? "GitHub" : "LinkedIn"} <ArrowUpRight size={16} />
        </a>
      ))}
    </div>
  );
}
export function Content({
  section,
  variant = "sde",
}: {
  section: Section;
  variant?: "sde" | "devops";
}) {
  const cv = useContext(Profile);
  const [selected, set] = useState(variant);
  const role = cv.variants[selected];
  const [step, choose] = useState(0);
  const [project, expand] = useState("");
  const stages = [
    [
      "GitHub Actions",
      "The five-stage workflow tags images with the commit SHA so a deployment can be traced to its source.",
    ],
    [
      "AWS EC2",
      "Terraform provisions the instance. Ansible configures the server.",
    ],
    [
      "Docker Compose",
      "Eight containers run on the EC2 host. Compose defines the services together.",
    ],
    ["Nagios", "Nagios monitors the deployed stack."],
  ];
  const all = section === "Safari";
  return (
    <article className={all ? "cv" : "panel"}>
      {all ? (
        <>
          <nav
            className="cvnav"
            onClick={(e) => {
              const a = (e.target as Element).closest("a");
              if (location.pathname === "/desktop" && a?.hash) {
                e.preventDefault();
                document.getElementById(a.hash.slice(1))?.scrollIntoView();
              }
            }}
          >
            <a href="/">
              <ArrowLeft size={16} /> Studio
            </a>
            <a href="#work">01 Work</a>
            <a href="#about">02 About</a>
            <a href="#contact">03 Contact</a>
          </nav>
          <div className="switch">
            {(["sde", "devops"] as const).map((k) => (
              <button
                key={k}
                aria-pressed={selected === k}
                onClick={() => {
                  set(k);
                  if (location.pathname.startsWith("/cv"))
                    history.replaceState(
                      null,
                      "",
                      k === "sde" ? "/cv" : "/cv/devops",
                    );
                }}
              >
                {k === "sde" ? "Full-stack" : "DevOps"}
              </button>
            ))}
          </div>
          <h1>{cv.name}</h1>
          <strong>{role.title}</strong>
          <p>{role.summary}</p>
          <a
            className="download"
            href={"/api/resume/" + selected + ".pdf"}
            download
          >
            <Download size={16} /> Download CV
          </a>
        </>
      ) : (
        <h1>{section === "Contact" ? "Messages" : section}</h1>
      )}
      {(all || section === "Projects") && (
        <section id="work">
          {all && <h2>01 / Selected work</h2>}
          {Object.entries(cv.projects).map(([key, p]) => (
            <div className="project" key={key}>
              <button
                aria-expanded={project === key}
                onClick={() => expand(project === key ? "" : key)}
              >
                {p.name} <ChevronDown size={20} />
              </button>
              <p>{selected === "sde" ? p.application : p.deployment}</p>
              {project === key && (
                <>
                  <p>{selected === "sde" ? p.deployment : p.application}</p>
                  <small>{p.stack.join(" · ")}</small>
                  {key === "nivaran" && (
                    <>
                      <h3>Deployment walkthrough</h3>
                      <div className="steps">
                        {stages.map(([name], i) => (
                          <button
                            key={name}
                            aria-pressed={step === i}
                            onClick={() => choose(i)}
                          >
                            {i + 1}. {name}
                          </button>
                        ))}
                      </div>
                      <p>{stages[step][1]}</p>
                    </>
                  )}
                </>
              )}
            </div>
          ))}
        </section>
      )}
      {(all || section === "About") && (
        <section id="about">
          {all ? (
            <h2>02 / Background</h2>
          ) : (
            <>
              <h2>{cv.name}</h2>
              <p>{role.summary}</p>
            </>
          )}
          {cv.education.map((e) => (
            <div key={e.school}>
              <strong>{e.school}</strong>
              <p>
                {e.program
                  ? e.program + " · CGPA " + e.cgpa
                  : e.results?.join(" · ")}
              </p>
            </div>
          ))}
          <h3>Training</h3>
          {cv.training.map((t) => (
            <p key={t.name}>
              {t.name} · {t.issuer} ({t.date})
            </p>
          ))}
          <p>{cv.achievements.join(" · ")}</p>
        </section>
      )}
      {(all || section === "Skills") && (
        <section>
          {all && <h2>Technical skills</h2>}
          {Object.entries({
            "Application development": ["React", "Node.js", "Express"],
            "Databases & caching": ["MongoDB", "PostgreSQL", "Redis"],
            "Cloud & operations": [
              "AWS",
              "Terraform",
              "Ansible",
              "Docker",
              "Docker Compose",
              "Nginx",
              "GitHub Actions",
              "Nagios",
            ],
          }).map(([name, skills]) => (
            <div key={name}>
              <strong>{name}</strong>
              <p>{skills.join(" · ")}</p>
            </div>
          ))}
        </section>
      )}
      {(all || section === "Contact") && (
        <section id="contact">
          {all ? <h2>03 / Contact</h2> : <Messages />}
          <Links />
        </section>
      )}
    </article>
  );
}
