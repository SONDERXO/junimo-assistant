import { memo } from 'react';
import Markdown from 'react-markdown';
import { wikiOrigin } from './wiki-reply';

const replyElements = [
  'p', 'br', 'ol', 'ul', 'li', 'a', 'strong', 'em', 'code', 'pre', 'blockquote',
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
];
const listItem = /^( {0,3})(\d{1,9}\\?[.)]|\\?[-+*])([ \t]+)(.*)$/;
const escapedBoldLabel = /^\\\*\\\*(.+?)\\\*\\\*/;

function normalizeReplyLists(text: string) {
  let fence: string | undefined;
  return text.split('\n').map((line) => {
    const marker = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line);
    if (marker) {
      if (!fence) fence = marker[1];
      else if (marker[1].startsWith(fence) && !marker[2].trim()) fence = undefined;
      return line;
    }
    if (fence) return line;
    return line.replace(listItem, (_, indent, bullet, gap, content) =>
      `${indent}${bullet.replace('\\', '')}${gap}${content.replace(escapedBoldLabel, '**$1**')}`,
    );
  }).join('\n');
}

export const ReplyContent = memo(function ReplyContent({ text, typing = false }: { text: string; typing?: boolean }) {
  return (
    <div className={`bubble answer reply-content${typing ? ' reply-typing' : ''}`}>
      <Markdown allowedElements={replyElements} skipHtml unwrapDisallowed
        urlTransform={(url) => url.startsWith(`${wikiOrigin}/`) ? url : undefined}
        components={{ a: ({ href, children }) => href ? <a href={href} target="_blank" rel="noreferrer"><u>{children}</u></a> : children }}
      >
        {normalizeReplyLists(text)}
      </Markdown>
    </div>
  );
});
