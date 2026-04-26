import React from 'react'

export const About = () => <Section title="About">A clean combined frontend and backend workspace for the Quad Solutions application.</Section>
export const Services = () => <Section title="Services">Application submission, document handling, support tickets, and admin review tools.</Section>
export const Contact = () => <Section title="Contact">Use the support form after signing in, or submit a public message from the support page.</Section>

function Section({ title, children }) {
  return <div className="mx-auto max-w-4xl px-6 py-16"><div className="rounded-3xl bg-white p-8 shadow-card"><h2 className="text-3xl font-bold text-slate-900">{title}</h2><p className="mt-3 text-slate-600">{children}</p></div></div>
}
