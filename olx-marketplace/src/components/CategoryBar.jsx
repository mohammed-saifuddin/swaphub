import React from 'react';
import {
  LayoutGrid,
  Smartphone,
  Laptop,
  Car,
  Armchair,
  Watch,
  Music,
  Building2,
} from 'lucide-react';
import { CATEGORIES } from '../data/categories';

const ICONS = {
  all: LayoutGrid,
  mobiles: Smartphone,
  electronics: Laptop,
  vehicles: Car,
  furniture: Armchair,
  fashion: Watch,
  sports: Music,
  realestate: Building2,
};

export default function CategoryBar({ selectedCategory, onSelectCategory }) {
  return (
    <nav className="category-bar" aria-label="Product categories">
      <div className="category-inner">
        {CATEGORIES.map((cat) => {
          const Icon = ICONS[cat.id] || LayoutGrid;
          const isActive = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              className={`cat-chip ${isActive ? 'active' : ''}`}
              onClick={() => onSelectCategory(cat.id)}
            >
              <Icon size={15} />
              <span>{cat.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
