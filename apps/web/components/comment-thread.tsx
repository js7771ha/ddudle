import { AttachmentGallery } from './attachment-gallery';
import { ReportForm } from './forms/report-form';
import type { PublicComment } from '../lib/api';

type CommentThreadProps = {
  comments: PublicComment[];
  canReport: boolean;
};

export function CommentThread({ comments, canReport }: CommentThreadProps) {
  return (
    <section aria-labelledby="comment-thread-heading">
      <h2 id="comment-thread-heading">댓글</h2>
      {comments.length === 0 ? <p>첫 댓글을 기다리고 있습니다.</p> : null}
      <ol>
        {comments.map((comment) => (
          <li key={comment.id}>
            <p>{comment.authorName}</p>
            <time dateTime={comment.createdAt}>{comment.createdAt}</time>
            <pre>{comment.contentMarkdown}</pre>
            <AttachmentGallery objectKeys={comment.imageObjectKeys} />
            {canReport ? <ReportForm targetId={comment.id} targetType="COMMENT" /> : null}
          </li>
        ))}
      </ol>
    </section>
  );
}
