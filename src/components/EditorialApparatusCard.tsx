import React, { useState, type ReactNode } from 'react';
import type { ApparatusType } from '../types/pilates';

import { getApparatusEditorialHero } from '../utils/instructorUxHelpers';

export interface EditorialApparatusImageProps {
  readonly apparatus: ApparatusType | 'mixed';
  readonly className?: string;
  readonly alt?: string;
  readonly eager?: boolean;
  readonly preferPortrait?: boolean;
}

export const EditorialApparatusImage: React.FC<EditorialApparatusImageProps> = ({
  apparatus,
  className = '',
  alt,
  eager = false,
  preferPortrait = false,
}) => {
  const hero = getApparatusEditorialHero(apparatus);
  const [stage, setStage] = useState<'webp' | 'png' | 'fallback'>('webp');
  const src =
    stage === 'webp'
      ? preferPortrait
        ? hero.portraitWebpSrc
        : hero.webpSrc
      : stage === 'png'
        ? hero.pngSrc
        : hero.fallbackSrc;

  return (
    <picture>
      {stage === 'webp' && !preferPortrait && (
        <source media="(max-width: 640px)" srcSet={hero.portraitWebpSrc} type="image/webp" />
      )}
      <img
        key={`${apparatus}-${stage}-${preferPortrait ? 'portrait' : 'wide'}`}
        src={src}
        alt={alt ?? `${hero.labelKo} 스튜디오 화보`}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        className={className}
        onError={() => {
          setStage((prev) => (prev === 'webp' ? 'png' : 'fallback'));
        }}
      />
    </picture>
  );
};

/** 작업 화면의 제목과 주 작업을 같은 위치에 둔다. */
export function MovementWorkspaceCover({
  apparatus = 'reformer',
  notebook,
  title,
  description,
  children,
}: {
  apparatus?: ApparatusType | 'mixed';
  notebook?: boolean;
  title: ReactNode;
  description: string;
  children: ReactNode;
}) {
  return (
    <header className="movement-workspace-cover atelier-heading">
      <div className="movement-workspace-cover__body" data-apparatus={notebook ? undefined : apparatus}>
        <h1 id="workspace-main-heading" tabIndex={-1}>{title}</h1>
        <p className="sr-only">{description}</p>
        {children && <div className="movement-workspace-cover__actions">{children}</div>}
      </div>
    </header>
  );
}
