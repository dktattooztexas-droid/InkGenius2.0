/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import React from 'react';

interface ArtistFilterPanelProps {
    sortOrder: 'default' | 'experience';
    setSortOrder: (order: 'default' | 'experience') => void;
    filterBooksOpen: boolean;
    setFilterBooksOpen: (isOpen: boolean) => void;
    filteredCount: number;
    totalCount: number;
}

const ArtistFilterPanel: React.FC<ArtistFilterPanelProps> = ({
    sortOrder,
    setSortOrder,
    filterBooksOpen,
    setFilterBooksOpen,
    filteredCount,
    totalCount
}) => {
    return (
        <div className="bg-gray-800/50 border border-gray-700/50 rounded-lg p-4 mb-6 flex flex-col sm:flex-row items-center justify-between gap-4 animate-fade-in">
            <div className="flex items-center flex-wrap gap-4">
                <div className="flex items-center gap-2">
                    <label htmlFor="sort-order" className="text-sm font-medium text-gray-300">Sort by:</label>
                    <select
                        id="sort-order"
                        value={sortOrder}
                        onChange={(e) => setSortOrder(e.target.value as 'default' | 'experience')}
                        className="bg-gray-700 border border-gray-600 text-gray-200 rounded-md py-1 px-2 text-sm focus:ring-1 focus:ring-amber-500 focus:outline-none"
                    >
                        <option value="default">Recommended</option>
                        <option value="experience">Experience</option>
                    </select>
                </div>
                <div className="flex items-center gap-2">
                    <input
                        id="books-open-filter"
                        type="checkbox"
                        checked={filterBooksOpen}
                        onChange={(e) => setFilterBooksOpen(e.target.checked)}
                        className="w-4 h-4 text-amber-500 bg-gray-700 border-gray-600 rounded focus:ring-amber-600 ring-offset-gray-800 focus:ring-2"
                    />
                    <label htmlFor="books-open-filter" className="text-sm font-medium text-gray-300">Books Open Only</label>
                </div>
            </div>
            <div className="text-sm text-gray-400 flex-shrink-0">
                Showing <span className="font-bold text-amber-400">{filteredCount}</span> of <span className="font-bold text-gray-200">{totalCount}</span>
            </div>
        </div>
    );
};

export default ArtistFilterPanel;
