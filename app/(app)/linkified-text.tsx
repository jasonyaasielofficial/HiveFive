import { Fragment } from "react";

const URL_RE = /((?:https?:\/\/|www\.)[^\s<>"']+)/gi;

function splitTrailingPunctuation(raw: string): [string, string] {
  let url = raw;
  let trail = "";
  while (url.length > 0 && /[.,;:!?)]$/.test(url)) {
    // Keep balanced closing parenthesis if the URL itself has an opening one
    if (url.endsWith(")") && (url.match(/\(/g)?.length ?? 0) >= (url.match(/\)/g)?.length ?? 0)) {
      break;
    }
    trail = url.slice(-1) + trail;
    url = url.slice(0, -1);
  }
  return [url, trail];
}

export default function LinkifiedText({ text }: { text: string }) {
  const parts = text.split(URL_RE);

  return (
    <>
      {parts.map((part, i) => {
        if (!part) return null;
        if (!/^(?:https?:\/\/|www\.)/i.test(part)) {
          return <Fragment key={i}>{part}</Fragment>;
        }
        const [cleanUrl, trail] = splitTrailingPunctuation(part);
        const href = /^https?:\/\//i.test(cleanUrl) ? cleanUrl : `https://${cleanUrl}`;
        return (
          <Fragment key={i}>
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="break-all font-medium text-[var(--accent)] underline underline-offset-2 hover:opacity-80"
            >
              {cleanUrl}
            </a>
            {trail}
          </Fragment>
        );
      })}
    </>
  );
}
