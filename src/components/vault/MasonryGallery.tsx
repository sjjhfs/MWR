"use client";

import { useEffect, useState } from 'react';
import { MediaCard } from './MediaCard';
import { useIsMobile } from '@/hooks/use-mobile';

interface MasonryGalleryProps {
  media: any[];
  artistId: string;
  onView: (id: string) => void;
}

/**
 * A responsive masonry-style gallery that distributes items across multiple columns
 * to achieve a Left-to-Right, Top-to-Bottom flow while filling all gaps.
 */
export function MasonryGallery({ media, artistId, onView }: MasonryGalleryProps) {
  const isMobile = useIsMobile();
  const [columns, setColumns] = useState<any[][]>([]);
  const [colCount, setColCount] = useState(4);

  useEffect(() => {
    const handleResize = () => {
      const width = window.innerWidth;
      let count = 4;
      if (width < 640) count = 1;
      else if (width < 1024) count = 2;
      else if (width < 1280) count = 3;
      
      setColCount(count);

      // Distribute items into columns (Row-major distribution for LTR flow)
      const newColumns: any[][] = Array.from({ length: count }, () => []);
      media.forEach((item, index) => {
        newColumns[index % count].push(item);
      });
      setColumns(newColumns);
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [media]);

  if (!media || media.length === 0) return null;

  return (
    <div className="flex gap-4 md:gap-6 items-start w-full">
      {columns.map((column, colIdx) => (
        <div key={colIdx} className="flex flex-col gap-4 md:gap-6 flex-1">
          {column.map((item) => (
            <MediaCard 
              key={item.id}
              media={item}
              artistId={artistId}
              index={0} // Index handled by parent viewer
              onView={() => onView(item.id)}
            />
          ))}
        </div>
      ))}
    </div>
  );
}
