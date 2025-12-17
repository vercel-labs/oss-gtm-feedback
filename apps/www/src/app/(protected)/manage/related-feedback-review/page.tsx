import { FindRelatedFeedbackButton } from "./components/find-related-feedback-button";
import { RelatedFeedbackList } from "./components/related-feedback-list";

export default async function RelatedFeedbackReviewPage() {
  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <div className="flex flex-col gap-6 p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-semibold text-2xl tracking-tight dark:text-neutral-50">
              Related Feedback Review
            </h1>
            <p className="text-muted-foreground dark:text-neutral-400 text-sm">
              Review and accept AI-suggested related feedback matches
            </p>
          </div>
          <FindRelatedFeedbackButton />
        </div>

        <RelatedFeedbackList />
      </div>
    </div>
  );
}
