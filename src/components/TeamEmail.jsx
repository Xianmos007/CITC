import { mailtoHref, teamEmail } from '../lib/mailto.js';

// The team's address, written out so people can also copy it.
export function TeamEmail({ subject }) {
  return <a href={mailtoHref(subject)}>{teamEmail}</a>;
}

// Shown in place of a list when the database can't be reached.
export function CantLoad() {
  return (
    <p>
      This page can’t load right now. Email us and we’ll help: <TeamEmail />
    </p>
  );
}
