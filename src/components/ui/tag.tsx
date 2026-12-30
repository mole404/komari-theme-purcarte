import { Badge } from "@radix-ui/themes";
import React, { useState, useRef, useLayoutEffect } from "react";

const TAG_GAP = 4; // 标签间距 gap-1
const BADGE_RESERVE = 44; // 放不下的标签折叠成 "+N" 时要预留的宽度
import { cn } from "@/utils";
import { useAppConfig } from "@/config";
import { allColors } from "@/config/default";
import type { ColorType } from "@/config/default";
import Tips from "./tips";

interface TagProps extends React.HTMLAttributes<HTMLDivElement> {
  tags: string[];
}

// 解析带颜色的标签
const parseTagWithColor = (tag: string) => {
  const colorMatch = tag.match(/<(\w+)>$/);
  if (colorMatch && colorMatch) {
    const color = colorMatch[1].toLowerCase();
    const text = tag.replace(/<\w+>$/, "");
    // 检查颜色是否在完整的颜色列表中
    if (allColors.includes(color as ColorType)) {
      return { text, color: color as ColorType };
    }
  }
  return { text: tag, color: null as unknown as ColorType | null };
};

interface TagItemProps {
  tag: string;
  badgeColor: ColorType;
  enableTransparentTags: boolean;
}

// 中文字形在 Windows 上只有 Regular/Bold 两档字重，西文 500 落到 400，
// 视觉上中文比数字细；这里只给中文段加重字重，西文维持原样。
const CJK_SPLIT = /([\u3000-\u303f\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uff00-\uffef]+)/;

const TagText: React.FC<{ text: string }> = ({ text }) => (
  <>
    {text.split(CJK_SPLIT).map((part, i) =>
      CJK_SPLIT.test(part) ? (
        <span key={i} className="font-semibold!">
          {part}
        </span>
      ) : (
        part
      )
    )}
  </>
);

const TagItem: React.FC<TagItemProps> = ({
  tag,
  badgeColor,
  enableTransparentTags,
}) => {
  const [isOverflow, setIsOverflow] = useState(false);
  const tagRef = useRef<HTMLDivElement>(null);
  const { text } = parseTagWithColor(tag);

  useLayoutEffect(() => {
    const element = tagRef.current;
    if (element && element.scrollWidth > element.clientWidth) {
      setIsOverflow(true);
    }
  }, [text]);

  const tagContent = !enableTransparentTags ? (
    <Badge
      ref={tagRef}
      color={badgeColor}
      variant="surface"
      className="text-sm !block !flex-shrink overflow-hidden !text-ellipsis">
      <label className="text-xs">
        <TagText text={text} />
      </label>
    </Badge>
  ) : (
    <div
      ref={tagRef}
      data-accent-color={badgeColor}
      className={cn(
        "rt-reset rt-Badge rt-r-size-1 !text-xs transition-colors rt-Badge-tag-transparent !block !flex-shrink overflow-hidden text-ellipsis"
      )}>
      <TagText text={text} />
    </div>
  );

  if (isOverflow) {
    return (
      <Tips className="w-full" mode="popup" side="top" trigger={tagContent}>
        {text}
      </Tips>
    );
  }

  return tagContent;
};

const Tag = React.forwardRef<HTMLDivElement, TagProps>(
  ({ className, tags, ...props }, ref) => {
    const { enableTransparentTags, tagDefaultColorList } = useAppConfig();

    const colorList = React.useMemo(() => {
      return tagDefaultColorList
        .split(",")
        .map((color: string) => color.trim()) as ColorType[];
    }, [tagDefaultColorList]);

    const rowRef = useRef<HTMLDivElement>(null);
    const itemRefs = useRef<Array<HTMLSpanElement | null>>([]);
    const [visibleCount, setVisibleCount] = useState(tags.length);

    // 单行显示：放不下的标签折叠成 "+N"（悬停看全部），保证卡片高度一致
    useLayoutEffect(() => {
      const row = rowRef.current;
      if (!row) return;

      const measure = () => {
        const limit = row.clientWidth;
        const widths = itemRefs.current
          .slice(0, tags.length)
          .map((el) => el?.getBoundingClientRect().width ?? 0);

        const fit = (max: number) => {
          let used = 0;
          let count = 0;
          for (const w of widths) {
            const next = used + (count > 0 ? TAG_GAP : 0) + w;
            if (next > max) break;
            used = next;
            count++;
          }
          return count;
        };

        let count = fit(limit);
        if (count < tags.length) {
          count = fit(Math.max(limit - BADGE_RESERVE - TAG_GAP, 0));
        }
        count = Math.min(tags.length, Math.max(count, tags.length > 0 ? 1 : 0));
        setVisibleCount((c) => (c === count ? c : count));
      };

      measure();
      const observer = new ResizeObserver(measure);
      observer.observe(row);
      return () => observer.disconnect();
    }, [tags, enableTransparentTags]);

    const hiddenCount = Math.max(0, tags.length - visibleCount);

    return (
      <div
        ref={(node) => {
          rowRef.current = node;
          if (typeof ref === "function") ref(node);
          else if (ref) ref.current = node;
        }}
        className={cn("relative flex flex-nowrap gap-1 w-full overflow-hidden", className)}
        {...props}>
        {tags.map((tag, index) => {
          const { color } = parseTagWithColor(tag);
          const badgeColor = color || colorList[index % colorList.length];
          return (
            <span
              key={index}
              ref={(el) => {
                itemRefs.current[index] = el;
              }}
              className={cn(
                "inline-flex shrink-0",
                index >= visibleCount && "invisible"
              )}>
              <TagItem
                tag={tag}
                badgeColor={badgeColor}
                enableTransparentTags={enableTransparentTags}
              />
            </span>
          );
        })}
        {hiddenCount > 0 && (
          <div className="absolute right-0 top-0 bottom-0 flex items-center">
            <Tips
              mode="popup"
              side="top"
              trigger={
                <span className="rt-reset rt-Badge rt-r-size-1 !text-xs bg-(--accent-a3) text-(--accent-11) rounded-md px-1.5 py-0.5 cursor-default">
                  +{hiddenCount}
                </span>
              }>
              <div className="flex flex-wrap gap-1">
                {tags.map((tag, index) => (
                  <span
                    key={index}
                    className="text-xs px-1.5 py-0.5 rounded-md bg-(--accent-a3) text-(--accent-11)">
                    {parseTagWithColor(tag).text}
                  </span>
                ))}
              </div>
            </Tips>
          </div>
        )}
      </div>
    );
  }
);

Tag.displayName = "Tag";

export { Tag };
