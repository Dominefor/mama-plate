import React, { useState } from 'react';
import { Utensils } from 'lucide-react';
import plateImg from '../assets/images/marina_healthy_plate_1796831668779.jpg';
import tvorogImg from '../assets/images/breakfast_tvorog_berries_1796831670540.jpg';
import codImg from '../assets/images/lunch_cod_buckwheat_1796831669533.jpg';
import soupImg from '../assets/images/dinner_light_soup_1796831671608.jpg';

const IMAGE_MAP = {
  plate: plateImg,
  tvorog: tvorogImg,
  cod: codImg,
  soup: soupImg,
};

interface RecipeImageProps {
  imageKey?: 'plate' | 'tvorog' | 'cod' | 'soup';
  title: string;
  className?: string;
}

export const RecipeImage: React.FC<RecipeImageProps> = ({ imageKey, title, className = '' }) => {
  const [hasError, setHasError] = useState(false);
  const src = imageKey ? IMAGE_MAP[imageKey] : undefined;

  if (!src || hasError) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#EFEAE0] dark:bg-[#2A2723] text-[#5E584F] dark:text-[#B8B1A6] p-4 text-center ${className}`}
      >
        <Utensils className="w-7 h-7 mb-1.5 text-[#2F6B4B] dark:text-[#6BB68B]" />
        <span className="text-xs font-medium line-clamp-2">{title}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={title}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={`object-cover ${className}`}
    />
  );
};
