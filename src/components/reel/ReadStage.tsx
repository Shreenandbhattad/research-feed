"use client";

import { ArticleBody } from "../article/ArticleBody";

export function ReadStage({ src, active }: { src: string; active: boolean }) {
  return (
    <div className="absolute inset-0 bg-[#f6f4ef]">
      <article className="safe-bottom h-full overflow-y-auto overscroll-contain px-5 pt-20 pb-28 text-black">
        <div className="mx-auto max-w-[36rem]">
          <ArticleBody src={src} active={active} />
        </div>
      </article>
    </div>
  );
}
