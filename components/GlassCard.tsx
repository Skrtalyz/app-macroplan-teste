
import React from 'react';

interface GlassCardProps {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
}

const GlassCard: React.FC<GlassCardProps> = ({ children, className = '', onClick }) => {
  return (
    <div 
      onClick={onClick}
      className={`glass rounded-3xl p-6 transition-all duration-300 hover:border-white/20 ${className}`}
    >
      {children}
    </div>
  );
};

export default GlassCard;
