'use client';

import { Search } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { Token } from '@/types';

interface Props {
  label: string;
  selectedToken: Token | null;
  onSelectToken: (token: Token) => void;
  onSearch: (query: string) => void;
  searchResults: Token[];
}

export const TokenSelector = ({
  label,
  selectedToken,
  onSelectToken,
  onSearch,
  searchResults,
}: Props) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    if (query.length >= 2) {
      onSearch(query);
    }
  };

  const handleSelectToken = (token: Token) => {
    onSelectToken(token);
    setIsOpen(false);
    setSearchQuery('');
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <label className="block text-sm font-medium text-gray-300 mb-2">{label}</label>
      
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg text-left hover:border-blue-500 transition-colors"
      >
        {selectedToken ? (
          <div>
            <div className="font-medium text-white">{selectedToken.symbol}</div>
            <div className="text-sm text-gray-400">{selectedToken.name}</div>
          </div>
        ) : (
          <span className="text-gray-500">Select a token</span>
        )}
      </button>

      {isOpen && (
        <div className="absolute z-10 mt-2 w-full bg-gray-800 border border-gray-700 rounded-lg shadow-xl max-h-80 overflow-hidden">
          <div className="p-3 border-b border-gray-700">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => handleSearch(e.target.value)}
                placeholder="Search tokens..."
                className="w-full pl-10 pr-4 py-2 bg-gray-900 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
                autoFocus
              />
            </div>
          </div>

          <div className="overflow-y-auto max-h-64">
            {searchResults.length > 0 ? (
              searchResults.map((token) => (
                <button
                  type="button"
                  key={token.id}
                  onClick={() => handleSelectToken(token)}
                  className="w-full px-4 py-3 text-left hover:bg-gray-700 transition-colors border-b border-gray-700 last:border-b-0"
                >
                  <div className="font-medium text-white">{token.symbol}</div>
                  <div className="text-sm text-gray-400">{token.name}</div>
                </button>
              ))
            ) : searchQuery.length >= 2 ? (
              <div className="px-4 py-8 text-center text-gray-500">No tokens found</div>
            ) : (
              <div className="px-4 py-8 text-center text-gray-500">
                Type at least 2 characters to search
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}