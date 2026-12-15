import React, { useState } from "react";
export const books = [
  {
    title: "A Tour of C++",
    label: "A Tour of C++",
    author: "Bjarne Stroustrup",
    topic: "C++",
    color: "#2063a3",
    note: "A compact tour of types, templates and the standard library. Try writing the same search with a loop and a ranges algorithm.",
  },
  {
    title: "Effective Modern C++",
    label: "Modern C++",
    author: "Scott Meyers",
    topic: "C++",
    color: "#b74534",
    note: "A practical guide to ownership and move semantics. Trace what happens when a container grows and its elements move.",
  },
  {
    title: "Learning React",
    label: "React",
    author: "Alex Banks & Eve Porcello",
    topic: "MERN",
    color: "#14758a",
    note: "Build a mental model of components and state. For a filtered project list, decide which values to store and which to derive.",
  },
  {
    title: "Node.js Design Patterns",
    label: "Node.js",
    author: "Mario Casciaro & Luciano Mammino",
    topic: "MERN",
    color: "#266448",
    note: "Explore asynchronous control flow and streams. Consider how an Express upload endpoint handles a slow storage service.",
  },
  {
    title: "MongoDB: The Definitive Guide",
    label: "MongoDB",
    author: "Shannon Bradshaw, Eoin Brazil & Kristina Chodorow",
    topic: "MERN",
    color: "#af5837",
    note: "Connect document design to access patterns. For a workout log, compare embedding each set with storing it separately.",
  },
  {
    title: "Designing Data-Intensive Applications",
    label: "Data Systems",
    author: "Martin Kleppmann & Chris Riccomini",
    topic: "System design",
    color: "#9f3856",
    note: "Reason about replication and consistency. What should someone see if they open a recently edited record on a second device?",
  },
  {
    title: "System Design Interview",
    label: "System Design",
    author: "Alex Xu",
    topic: "System design",
    color: "#544484",
    note: "Practice turning an open question into an architecture. Start with requirements, estimate load and explain the first bottleneck.",
  },
];
export default function Books() {
  const [index, set] = useState(
    () =>
      Math.max(
        0,
        Math.min(
          6,
          Number(
            new URLSearchParams(
              typeof location === "undefined" ? "" : location.search,
            ).get("book"),
          ) || 0,
        ),
      ) | 0,
  );
  const book = books[index];
  return (
    <article className="panel library">
      <h1>Bookshelf</h1>
      <div className="volumes">
        {books.map((item, i) => (
          <button
            type="button"
            aria-pressed={i === index}
            aria-label={item.title}
            key={item.title}
            onClick={() => set(i)}
            style={{ backgroundColor: item.color }}
          >
            <span>{item.label}</span>
            <small>0{i + 1}</small>
          </button>
        ))}
      </div>
      <section aria-live="polite">
        <small>
          0{index + 1} / {book.topic}
        </small>
        <h2>{book.title}</h2>
        <strong>{book.author}</strong>
        <p>{book.note}</p>
      </section>
    </article>
  );
}
