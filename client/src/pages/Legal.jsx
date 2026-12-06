import React from 'react';
import Header from '../ui/Header.jsx';
import Footer from '../ui/Footer.jsx';

const updated = 'December 6, 2026';

function TermsContent() {
  return (
    <>
      <article>
        <h2>Using GameForge</h2>
        <p>Use GameForge lawfully and keep your sign-in details secure. You are responsible for activity under your account and for keeping copies of projects you cannot afford to lose.</p>
      </article>
      <article>
        <h2>Your games and content</h2>
        <p>You keep the rights you have in the games, artwork, audio, and other material you add. You must have permission to use that material. When you save a project, you allow GameForge to store and process it to provide the editor, previews, exports, and account features.</p>
        <p>Publishing makes the exported game, its title, creator name, description, and thumbnail available at a public link. Anyone with that link can view and play it. You can unpublish it from the editor.</p>
      </article>
      <article>
        <h2>Content rules</h2>
        <p>Do not use GameForge to publish unlawful or infringing material, malicious content, non-consensual personal information, or content that threatens or targets people. Use the report control on a published game to flag a concern.</p>
      </article>
      <article>
        <h2>Accounts and removal</h2>
        <p>You can change your password or delete your account in Account Settings. Deleting an account removes its saved projects, uploaded assets, snapshots, and published games. Reports already submitted are kept without reporter account details so they remain available for safety review.</p>
      </article>
      <article>
        <h2>Service availability</h2>
        <p>GameForge is provided as an evolving browser-based tool. Features may change, and access can be interrupted. Keep an exported copy of important projects. Nothing on this page limits rights that applicable law does not allow a service to limit.</p>
      </article>
    </>
  );
}

function PrivacyContent() {
  return (
    <>
      <article>
        <h2>Information GameForge stores</h2>
        <p>When you create an account, GameForge stores your email address, username, sign-in identifiers, password hash when you use a password, refresh-session hashes, and preferences. Saved projects include scenes, events, metadata, uploaded artwork or audio, and version snapshots. Guest edits remain in browser memory until you save or export them.</p>
      </article>
      <article>
        <h2>Why it is used</h2>
        <p>Account and session information is used to sign you in, protect access, and support password recovery. Project and asset data is used to edit, save, playtest, export, publish, and unpublish your games. Reports contain the published game identifier and title, a selected category, your report text, and the time submitted. The report form does not ask for your name or email address.</p>
      </article>
      <article>
        <h2>Sign-in, cookies, and providers</h2>
        <p>Email/password sign-in and optional Google sign-in are supported. A secure, HTTP-only cookie keeps a signed-in session active; short-lived access tokens stay in browser memory. Password recovery emails are sent through the configured transactional email provider. The application is hosted by its configured hosting and database providers, which process requests and stored data to operate the service. When Vercel Speed Insights is enabled for the deployment, GameForge sends page-performance measurements to Vercel so site speed and Core Web Vitals can be monitored.</p>
      </article>
      <article>
        <h2>Public games and reports</h2>
        <p>Published games and their public page details can be viewed by anyone with the link. Unpublishing removes the game from the public play route. Reports are retained separately from account records and are not automatically deleted when a game is unpublished or an account is deleted.</p>
      </article>
      <article>
        <h2>Retention and your choices</h2>
        <p>Account and project data is kept while your account exists. You can delete the account in Account Settings; this removes the account, its projects, assets, snapshots, and published games. Password-reset tokens expire after 20 minutes and are single-use. Submitted reports are retained for safety review.</p>
      </article>
      <article>
        <h2>Privacy requests</h2>
        <p>You can delete your account from Account Settings. A dedicated privacy contact address has not been configured for this deployment. Do not include sensitive personal information in a game report.</p>
      </article>
    </>
  );
}

export default function LegalPage({ user, kind = 'terms' }) {
  const isPrivacy = kind === 'privacy';
  const title = isPrivacy ? 'Privacy Notice' : 'Terms of Service';
  return (
    <div className="gf-site">
      <Header user={user} />
      <main className="site-main interior legal-page">
        <div className="section-kicker"><span />GameForge policies</div>
        <h1>{title}<span>.</span></h1>
        <p className="legal-updated">Last updated {updated}</p>
        <div className="reading legal-reading">
          {isPrivacy ? <PrivacyContent /> : <TermsContent />}
        </div>
      </main>
      <Footer />
    </div>
  );
}
