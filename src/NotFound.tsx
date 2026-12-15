import React from "react";
export default function NotFound() {
  return (
    <main className="missing">
      <div>
        <a href="/" className="brand" aria-label="Sachin Kumar home">
          S<i>K</i>
          <em>.</em>
        </a>
        <p>404</p>
        <h1>Page not found</h1>
        <p>
          This link may be out of date. Explore the studio or go straight to my
          work.
        </p>
        <nav>
          <a href="/" className="view">
            Back to studio
          </a>
          <a href="/projects">Projects</a>
          <a href="/cv">View CV</a>
        </nav>
      </div>
    </main>
  );
}
