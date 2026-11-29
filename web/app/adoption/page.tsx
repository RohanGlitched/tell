// Copyright (C) 2026 Rohan Borade
// SPDX-License-Identifier: Apache-2.0

import type { Metadata } from 'next';
import Link from 'next/link';
import { adoption, fmtDate, surveyRerun, wave3, type OutreachRow, type SurveySnapshot } from '@/lib/content';
import { CtaRow, Page, PageHead, Section, Slot, Stat, StatusPill } from '@/components/ui';

export const metadata: Metadata = {
  title: 'Adoption',
  description: 'Who uses Tell, read from GitHub’s public API: stars, repositories running the Action, outreach to Midnight teams and what got fixed.',
};

const STATE_TEXT: Record<OutreachRow['state'], string> = {
  pending: 'not sent yet',
  sent: 'note sent',
  open: 'open',
  closed: 'closed',
  merged: 'merged',
  unknown: 'could not read',
};

const KIND_TEXT: Record<OutreachRow['kind'], string> = { issue: 'GitHub issue', pr: 'pull request', note: 'private note' };

export default function AdoptionPage() {
  const a = adoption;
  const official = a.outreach.filter((o) => o.official);
  const fetched = a.fetchedAt ? `${fmtDate(a.fetchedAt)}, ${new Date(a.fetchedAt).toISOString().slice(11, 16)} UTC` : 'not yet';

  return (
    <Page>
      <PageHead kicker={`Read from GitHub on ${fetched}`} title="Who uses Tell">
        <p>
          The numbers below are as small as they are. A script reads them from GitHub’s public API and the page shows them with the date. Teams we wrote to
          are never named or listed one by one here: only the totals are shown. Midnight’s own example repositories are named and linked.
        </p>
      </PageHead>

      <div className="wrap pt-12 sm:pt-16">
      <dl className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4" data-testid="adoption-figures">
        <Stat n={a.repo.stars ?? '–'} label="stars on RohanGlitched/tell" />
        <Stat n={a.repo.forks ?? '–'} label="forks" />
        <Stat
          n={a.action.counted ? (a.action.otherRepositories ?? 0) : '–'}
          label="repositories outside ours running the Tell Action"
          note={a.action.counted ? undefined : 'Counted only when the script runs with a GitHub token (code search needs one).'}
        />
        <Stat
          n={`${a.totals.leaksFixed ?? a.totals.fixed} / ${a.totals.leaks ?? a.totals.contacted}`}
          label="leaks fixed: 11 team issues and 1 upstream issue"
          note="The upstream pull request is a proposed README change, not a leak, so it is not counted."
        />
      </dl>
      </div>

      <Section
        id="outreach"
        note="Outreach"
        noteText="Teams are never named here. Findings are theirs to fix."
        title="Outreach to teams"
        intro="Outreach so far: 11 team issues + 1 upstream issue + 1 upstream PR. Each team whose contract had a finding in the survey that we confirmed by hand got a public GitHub issue on its own repository. It says only that the scanner found something and asks where to send the details; the first version named the file and the kind of finding, and we edited that out the same day. Only the totals are shown here, so the page cannot be matched to a team."
      >
        <dl className="grid gap-6 sm:grid-cols-4" data-testid="outreach-totals">
          <Stat n={a.teams.contacted} label="teams contacted" />
          <Stat n={a.teams.replied} label="replied" />
          <Stat n={a.teams.fixed} label="fixed" />
          <Stat n={a.teams.open} label="issues still open" />
        </dl>
        <p className="mt-3 max-w-[72ch] text-[14px] text-[var(--graphite)]">
          Replies count comments from anyone other than us. On {fmtDate(a.fetchedAt)} the 11 team issues had no replies, and the{' '}
          <a href="#rerun">November 29 survey re-run</a> found that none of the 11 teams had changed the flagged code.
        </p>
      </Section>

      <Section id="examples" tone="mist" note="Upstream" noteText="Midnight's own examples may be named and linked." title="Midnight’s own examples" intro="A finding in an official example, filed as a public issue, with a README pull request beside it.">
        <OutreachTable rows={official} />
        <h3 className="mt-8 font-[family-name:var(--serif)] text-[19px] font-medium">{wave3.upstream.title}</h3>
        <ol className="mt-3 space-y-2.5" data-testid="upstream-events">
          {wave3.upstream.events.map((e) => (
            <li key={e.date + e.text.slice(0, 12)} className="grid gap-1 text-[15px] sm:grid-cols-[150px_1fr]">
              <span className="num font-semibold">{fmtDate(e.date)}</span>
              <span>
                {e.text} {e.href && <a href={e.href}>Source</a>}
              </span>
            </li>
          ))}
        </ol>
        <p className="mt-4 max-w-[72ch] text-[14.5px] text-[var(--graphite)]">{wave3.upstream.note}</p>
      </Section>

      <Section
        id="rerun"
        note="Did anything change?"
        noteText="The same scan, the same repositories, after the notes."
        title="The survey, before and after"
        intro={
          <>
            The <Link href="/survey">buildathon survey</Link> run again over the same repositories, to see whether anything changed after the notes went out.
          </>
        }
      >
        <div className="mb-4">
          <StatusPill status={surveyRerun.status} />
        </div>
        <div className="grid gap-5 md:grid-cols-2">
          <Snapshot title="Before" s={surveyRerun.before} />
          {surveyRerun.after ? (
            <Snapshot title="After" s={surveyRerun.after} />
          ) : (
            <Slot title="After: re-run pending" testId="rerun-slot">
              {surveyRerun.note}
            </Slot>
          )}
        </div>
        {surveyRerun.after ? <p className="mt-4 max-w-[72ch] text-[15px] leading-relaxed text-[var(--graphite)]">{surveyRerun.note}</p> : null}
      </Section>

      <Section id="repository" tone="mist" note="GitHub" noteText="Public counts, plus traffic when the token can read it." title="The repository">
        <dl className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <Stat n={a.repo.watchers ?? '–'} label="watching" />
          <Stat n={a.repo.openIssues ?? '–'} label={`open issues and pull requests on ${fmtDate(a.fetchedAt)}`} />
          <Stat n={a.traffic?.uniqueVisitors14d ?? '–'} label="unique visitors, last 14 days" note={a.traffic ? undefined : 'Traffic needs a token with push access.'} />
          <Stat n={a.traffic?.uniqueCloners14d ?? '–'} label="unique cloners, last 14 days" note={a.traffic ? undefined : 'Traffic needs a token with push access.'} />
        </dl>
        {a.traffic?.since && (
          <p className="mt-6 max-w-[70ch] text-[14.5px] text-[var(--graphite)]" data-testid="traffic-since">
            Since {fmtDate(a.traffic.since)}: {a.traffic.viewsSince ?? 0} repository views and {a.traffic.clonesSince ?? 0} clones, kept day by day across runs of the
            script because GitHub keeps only 14 days.
            {a.traffic.referrers && a.traffic.referrers.length > 0 && <> Top referring sites: {a.traffic.referrers.slice(0, 5).map((r) => `${r.site} (${r.views})`).join(', ')}.</>}
          </p>
        )}
      </Section>

      <Section id="method" note="Method" noteText="Run the script yourself; the page renders its output." title="How these numbers are made">
        <div className="grid gap-8 lg:grid-cols-[1.2fr_1fr]">
          <div className="space-y-3 text-[15.5px]">
            <p>
              <code>web/scripts/adoption.mjs</code> calls GitHub’s REST API and writes <code>web/data/adoption.json</code>, which this page renders. Run it
              yourself:
            </p>
            <pre className="mono overflow-x-auto rounded-md bg-[var(--mist)] p-3.5 text-[12.5px] leading-[1.7]">{`node web/scripts/adoption.mjs
# with a token, also counts repositories using the Action:
GITHUB_TOKEN=… node web/scripts/adoption.mjs`}</pre>
            <p className="text-[var(--graphite)]">{a.action.reason}</p>
            <p className="text-[var(--graphite)]">
              Team issue URLs live in a file kept out of the public repository; the output holds only labels, states and counts.
            </p>
          </div>
          <div>
            <h3 className="text-[17px] font-bold">Last run</h3>
            <ul className="mt-2 space-y-1 text-[14.5px] text-[var(--graphite)]">
              <li>Fetched: {fetched}</li>
              <li>Authenticated: {a.authenticated ? 'yes' : 'no'}</li>
              <li>Problems: {a.errors.length ? a.errors.join('; ') : 'none'}</li>
            </ul>
          </div>
        </div>
        <CtaRow
          links={[
            { href: '/wave3', label: 'What changed in Wave 3', primary: true },
            { href: '/teams', label: 'Who Tell is for' },
            { href: '/survey', label: 'The survey' },
          ]}
        />
      </Section>
    </Page>
  );
}

function OutreachTable({ rows }: { rows: OutreachRow[] }) {
  if (rows.length === 0) return <p className="text-[15px] text-[var(--graphite)]">Nothing recorded yet.</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[560px] border-collapse text-[14.5px]" data-testid="outreach-table">
        <thead>
          <tr className="border-b-2 border-[var(--indigo)] text-left">
            <th className="py-2 pr-3 font-semibold">Who</th>
            <th className="py-2 pr-3 font-semibold">About</th>
            <th className="py-2 pr-3 font-semibold">How</th>
            <th className="py-2 pr-3 font-semibold">Since</th>
            <th className="py-2 pr-3 font-semibold">State</th>
            <th className="py-2 pr-3 text-right font-semibold">Replies</th>
            <th className="py-2 font-semibold">Fixed</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((o) => (
            <tr key={o.id} className="border-b border-[var(--rule)] align-top">
              <td className="py-2.5 pr-3 font-medium">
                {/* only midnightntwrk repositories carry a URL in adoption.json */}
                {o.official && o.url ? <a href={o.url}>{o.label}</a> : o.label}
              </td>
              <td className="py-2.5 pr-3 text-[var(--graphite)]">{o.topic ?? '–'}</td>
              <td className="py-2.5 pr-3 text-[var(--graphite)]">{KIND_TEXT[o.kind]}</td>
              <td className="num py-2.5 pr-3 text-[var(--graphite)]">{o.openedAt ? fmtDate(o.openedAt) : '–'}</td>
              <td className="py-2.5 pr-3">
                {o.state === 'closed' && o.stateReason === 'not_planned' ? 'closed as not planned' : STATE_TEXT[o.state]}
                {o.closedAt ? `, ${fmtDate(o.closedAt)}` : ''}
              </td>
              <td className="num py-2.5 pr-3 text-right">{o.replies ?? '–'}</td>
              <td className="py-2.5">
                {o.fixed ? (o.official && o.fixUrl ? <a href={o.fixUrl}>yes</a> : 'yes') : o.counted === false ? 'not a leak' : o.official && o.state === 'closed' ? 'example retired' : 'not yet'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Snapshot({ title, s }: { title: string; s: SurveySnapshot }) {
  const total = Object.values(s.grades).reduce((x, y) => x + y, 0);
  return (
    <div className="rounded-lg border border-[var(--rule)] bg-white p-5">
      <p className="label">
        {title} · {fmtDate(s.date)}
      </p>
      <dl className="mt-3 grid grid-cols-3 gap-4">
        <div>
          <dt className="text-[13px] text-[var(--graphite)]">projects</dt>
          <dd className="num font-[family-name:var(--serif)] text-[30px] font-medium">{s.projectsAnalyzed}</dd>
        </div>
        <div>
          <dt className="text-[13px] text-[var(--graphite)]">contracts</dt>
          <dd className="num font-[family-name:var(--serif)] text-[30px] font-medium">{s.contractsAnalyzed}</dd>
        </div>
        <div>
          <dt className="text-[13px] text-[var(--graphite)]">medium or worse</dt>
          <dd className="num font-[family-name:var(--serif)] text-[30px] font-medium">{s.mediumOrWorse}</dd>
        </div>
      </dl>
      <p className="mono mt-3 text-[13px] text-[var(--graphite)]">
        {(['A', 'B', 'C', 'D', 'F'] as const).map((g) => `${g} ${s.grades[g]}`).join(' · ')} ({total} graded)
      </p>
    </div>
  );
}
