'use client'

import { useState } from 'react'
import { MessageCircle, Send } from 'lucide-react'
import { cn } from '@/lib/utils'

/**
 * Comment interface
 */
interface Comment {
  id: string
  author: string
  content: string
  createdAt: string
}

/**
 * Comments Section Component
 *
 * Displays with:
 * - Comment count title
 * - Text input area
 * - Submit button
 */
interface CommentsSectionProps {
  comments?: Comment[]
  onAddComment?: (content: string) => void
}

export function CommentsSection({ comments = [], onAddComment }: CommentsSectionProps) {
  const [newComment, setNewComment] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async () => {
    if (!newComment.trim()) return

    setIsSubmitting(true)
    try {
      await onAddComment?.(newComment)
      setNewComment('')
    } catch (error) {
      console.error('Failed to add comment:', error)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section className="my-12">
      {/* Title with Count */}
      <h3 className="mb-6 flex items-center gap-2 text-xl font-bold text-foreground">
        <MessageCircle className="h-5 w-5" />
        댓글
        <span className="ml-1 text-base font-normal text-muted-foreground">
          {comments.length}개
        </span>
      </h3>

      {/* Comment Input */}
      <div className="mb-8 rounded-xl border bg-card p-4">
        <textarea
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
          placeholder="댓글을 입력하세요..."
          className="w-full min-h-[100px] resize-y border-0 bg-transparent text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-0"
          disabled={isSubmitting}
        />
        <div className="flex items-center justify-end pt-3 border-t border-border">
          <button
            onClick={handleSubmit}
            disabled={!newComment.trim() || isSubmitting}
            className={cn(
              'inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-colors',
              newComment.trim() && !isSubmitting
                ? 'bg-primary text-primary-foreground hover:bg-primary/90'
                : 'bg-muted text-muted-foreground cursor-not-allowed'
            )}
          >
            {isSubmitting ? (
              <>
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" />
                <span>등록 중...</span>
              </>
            ) : (
              <>
                <Send className="h-4 w-4" />
                <span>댓글 등록</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Comments List */}
      {comments.length > 0 ? (
        <div className="space-y-4">
          {comments.map((comment) => (
            <div
              key={comment.id}
              className="rounded-lg border bg-card p-4"
            >
              {/* Comment Header */}
              <div className="mb-2 flex items-center justify-between">
                <span className="font-semibold text-foreground">{comment.author}</span>
                <span className="text-xs text-muted-foreground">
                  {new Date(comment.createdAt).toLocaleString('ko-KR', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>

              {/* Comment Content */}
              <p className="text-sm leading-relaxed text-muted-foreground">
                {comment.content}
              </p>
            </div>
          ))}
        </div>
      ) : (
        <div className="py-12 text-center text-muted-foreground">
          <MessageCircle className="mx-auto mb-3 h-12 w-12 opacity-50" />
          <p>아직 댓글이 없습니다. 첫 번째 댓글을 작성해보세요!</p>
        </div>
      )}
    </section>
  )
}
