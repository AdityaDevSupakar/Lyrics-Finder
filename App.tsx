import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { SongDetails, Source, HistoryEntry, Person } from './types';
import { LANGUAGES } from './constants';
import { getSongLyrics, getSimilarSongs, getAlbumSongs } from './services/geminiService';

const HISTORY_KEY = 'gemini-lyrics-finder-history';
const THEME_KEY = 'theme';
const CACHE_PREFIX = 'song-cache-';
const MAX_HISTORY_SIZE = 15;

// --- ICONS ---
const SearchIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
        <path fillRule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clipRule="evenodd" />
    </svg>
);
const UserCircleIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-full h-full text-gray-400 dark:text-gray-500">
        <path fillRule="evenodd" d="M18.685 19.097A9.723 9.723 0 0 0 21.75 12c0-5.385-4.365-9.75-9.75-9.75S2.25 6.615 2.25 12a9.723 9.723 0 0 0 3.065 7.097A9.716 9.716 0 0 0 12 21.75a9.716 9.716 0 0 0 6.685-2.653Zm-12.54-1.285A7.486 7.486 0 0 1 12 15a7.486 7.486 0 0 1 5.855 2.812A8.224 8.224 0 0 1 12 20.25a8.224 8.224 0 0 1-5.855-2.438ZM15.75 9a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0Z" clipRule="evenodd" />
    </svg>
);
const SunIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" /></svg>;
const MoonIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" /></svg>;
const CloudOfflineIcon = () => <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5 mr-2"><path fillRule="evenodd" d="M2.274 12.213A8.25 8.25 0 0 1 12.001 3.75a8.25 8.25 0 0 1 9.703 8.312c.032.22.064.438.094.656a4.5 4.5 0 0 1-1.29 8.857h-1.637a.75.75 0 0 1 0-1.5h1.637a3 3 0 0 0 0-6c-.033-.23-.067-.457-.105-.682a6.75 6.75 0 0 0-12.982-1.332 5.25 5.25 0 0 0-4.992 5.138v.002a5.25 5.25 0 0 0 5.25 5.25h3a.75.75 0 0 1 0 1.5h-3a6.75 6.75 0 0 1-6.726-6.488Z" clipRule="evenodd" /><path fillRule="evenodd" d="M11.772 17.72a.75.75 0 0 1 .918-.544l4.5 1.5a.75.75 0 0 1-.544.918l-4.5-1.5a.75.75 0 0 1-.374-.374Zm-2.42-3.14a.75.75 0 0 1 .544-.918l4.5-1.5a.75.75 0 1 1 .374.918l-4.5 1.5a.75.75 0 0 1-.918-.374Zm-2.41-3.13a.75.75 0 0 1 .918-.544l4.5 1.5a.75.75 0 1 1-.544.918l-4.5-1.5a.75.75 0 0 1-.374-.374Z" clipRule="evenodd" /></svg>;
const ClipboardIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>;
const CheckIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>;
// --- END ICONS ---

const cardStyles = "bg-white/20 dark:bg-gray-900/30 backdrop-blur-lg border border-white/20 dark:border-white/10 p-6 rounded-xl shadow-lg";

const Loader = () => {
    return (
        <div className="flex flex-col items-center justify-center space-y-4">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-400"></div>
            <p className="text-gray-600 dark:text-indigo-300">Please wait, your lyrics are loading...</p>
            <p className="text-gray-600 dark:text-indigo-300">Wait for a minute...</p>
        </div>
    );
};

const LyricsCard: React.FC<{ title: string; content: string; }> = ({ title, content }) => {
    const [isCopied, setIsCopied] = useState(false);

    const handleCopy = () => {
        navigator.clipboard.writeText(content);
        setIsCopied(true);
        setTimeout(() => setIsCopied(false), 2000);
    };

    return (
        <div className={`${cardStyles} w-full`}>
            <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-bold text-indigo-900/80 dark:text-indigo-300">{title}</h2>
                <button
                    onClick={handleCopy}
                    className="p-2 rounded-full hover:bg-black/10 dark:hover:bg-white/10 transition-colors"
                    aria-label="Copy lyrics"
                    title="Copy lyrics"
                >
                    {isCopied ? <CheckIcon /> : <ClipboardIcon />}
                </button>
            </div>
            <div className="w-full h-96 overflow-y-auto overscroll-contain bg-black/5 dark:bg-black/20 text-gray-800 dark:text-gray-200 p-4 rounded-md custom-scrollbar">
                <pre className="whitespace-pre-wrap font-sans text-sm">{content}</pre>
            </div>
        </div>
    );
};

const SourcesCard: React.FC<{ sources: Source[] }> = ({ sources }) => {
    if (sources.length === 0) {
        return null;
    }

    return (
        <div className={`${cardStyles} w-full`}>
            <h2 className="text-xl font-bold mb-4 text-indigo-900/80 dark:text-indigo-300">Sources</h2>
            <ul className="space-y-2">
                {sources.map((source, index) => (
                    <li key={index} className="truncate">
                        <a
                            href={source.uri}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-gray-700 dark:text-gray-300 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors duration-200 underline"
                            title={source.uri}
                        >
                            {index + 1}. {source.title || source.uri}
                        </a>
                    </li>
                ))}
            </ul>
        </div>
    );
};

const SuggestionsCard: React.FC<{
    filmName: string;
    albumSuggestions: string[];
    similarSuggestions: string[];
    onSuggestionClick: (songTitle: string) => void;
}> = ({ filmName, albumSuggestions, similarSuggestions, onSuggestionClick }) => {
    const hasAlbumSuggestions = albumSuggestions && albumSuggestions.length > 0;
    const hasSimilarSuggestions = similarSuggestions && similarSuggestions.length > 0;

    if (!hasAlbumSuggestions && !hasSimilarSuggestions) {
        return null;
    }

    const albumTitle = filmName && filmName !== 'N/A' 
        ? `More from ${filmName}` 
        : 'More from this Film/Album';

    const suggestionButton = (song: string, index: number) => {
        const songTitleOnly = song.includes(' by ') ? song.split(' by ')[0].trim() : song;
        return (
            <button
                key={`${song}-${index}`}
                onClick={() => onSuggestionClick(songTitleOnly)}
                className="bg-white/40 dark:bg-gray-700/60 hover:bg-white/80 dark:hover:bg-gray-700 text-gray-800 dark:text-gray-200 font-medium py-2 px-4 rounded-full transition-colors duration-200"
                title={song}
            >
                {song}
            </button>
        );
    };

    return (
        <div className={`${cardStyles} w-full`}>
            {hasAlbumSuggestions && (
                <div className={hasSimilarSuggestions ? 'mb-8' : ''}>
                    <h2 className="text-xl font-bold mb-4 text-indigo-900/80 dark:text-indigo-300">
                        {albumTitle}
                    </h2>
                    <div className="flex flex-wrap gap-2">
                        {albumSuggestions.map(suggestionButton)}
                    </div>
                </div>
            )}
            {hasSimilarSuggestions && (
                <div>
                    <h2 className="text-xl font-bold mb-4 text-indigo-900/80 dark:text-indigo-300">
                       Other Related Songs,Which You Might Also Like :-
                    </h2>
                    <div className="flex flex-wrap gap-2">
                        {similarSuggestions.map(suggestionButton)}
                    </div>
                </div>
            )}
        </div>
    );
};


const HistoryCard: React.FC<{
    history: HistoryEntry[];
    onHistoryClick: (entry: HistoryEntry) => void;
    onClearHistory: () => void;
}> = ({ history, onHistoryClick, onClearHistory }) => {
    if (history.length === 0) {
        return null;
    }

    return (
        <div className={`${cardStyles} w-full mt-8`}>
            <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-bold text-indigo-900/80 dark:text-indigo-300">Search History</h2>
                <button
                    onClick={onClearHistory}
                    className="text-sm text-gray-500 dark:text-gray-400 hover:text-black dark:hover:text-white transition-colors"
                    aria-label="Clear search history"
                >
                    Clear History
                </button>
            </div>
            <ul className="space-y-2 max-h-60 overflow-y-auto overscroll-contain custom-scrollbar pr-2">
                {history.map((entry, index) => (
                    <li key={`${entry.songTitle}-${entry.language}-${index}`}>
                        <button
                            onClick={() => onHistoryClick(entry)}
                            className="w-full text-left p-2 rounded-md hover:bg-black/10 dark:hover:bg-white/10 transition-colors"
                        >
                            <p className="text-gray-800 dark:text-gray-200 font-medium truncate" title={entry.songTitle}>{entry.songTitle}</p>
                            <p className="text-xs text-gray-500 dark:text-gray-400">Language: {entry.language}</p>
                        </button>
                    </li>
                ))}
            </ul>
        </div>
    );
};

interface PersonWithRole extends Person {
    role: string;
}

const PeopleCard: React.FC<{ people: PersonWithRole[] }> = ({ people }) => {
    if (people.length === 0) {
        return null;
    }

    const ImageWithFallback: React.FC<{ src: string; alt: string }> = ({ src, alt }) => {
        const [imgSrc, setImgSrc] = useState(src);
        const [hasError, setHasError] = useState(false);

        useEffect(() => {
            setImgSrc(src);
            setHasError(false);
        }, [src]);

        const handleError = () => {
            if (!hasError) {
                setHasError(true);
            }
        };

        return (
            <div className="w-full h-32 bg-gray-200 dark:bg-gray-700/50 rounded-t-lg flex items-center justify-center overflow-hidden">
                {hasError || !imgSrc || imgSrc === 'N/A' ? (
                    <UserCircleIcon />
                ) : (
                    <img
                        src={imgSrc}
                        alt={alt}
                        className="w-full h-full object-cover"
                        onError={handleError}
                        loading="lazy"
                    />
                )}
            </div>
        );
    };

    return (
        <div className={`${cardStyles} w-full`}>
            <h2 className="text-xl font-bold mb-4 text-indigo-900/80 dark:text-indigo-300">Featured Artists</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {people.map((person, index) => (
                    <a
                        key={`${person.name}-${index}`}
                        href={`https://www.google.com/search?q=${encodeURIComponent(person.name)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="bg-black/5 dark:bg-white/5 rounded-lg overflow-hidden group transition-transform duration-200 ease-in-out hover:scale-105 hover:shadow-xl"
                    >
                        <ImageWithFallback src={person.imageUrl} alt={person.name} />
                        <div className="p-3 text-center">
                            <p className="font-semibold text-sm text-gray-800 dark:text-gray-200 truncate group-hover:text-indigo-500 dark:group-hover:text-indigo-300" title={person.name}>
                                {person.name}
                            </p>
                            <p className="text-xs text-gray-500 dark:text-gray-400">{person.role}</p>
                        </div>
                    </a>
                ))}
            </div>
        </div>
    );
};

const ThemeToggle: React.FC<{ theme: string; toggleTheme: () => void }> = ({ theme, toggleTheme }) => (
    <button
        onClick={toggleTheme}
        className="absolute top-4 right-4 p-2 rounded-full text-gray-500 dark:text-gray-400 hover:bg-black/10 dark:hover:bg-white/10 transition-colors"
        aria-label="Toggle theme"
    >
        {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
    </button>
);

const InitialStateMessage = () => (
    <div className={`${cardStyles} text-center`}>
        <h2 className="text-2xl font-bold mb-2 text-gray-800 dark:text-gray-200">Find Your Favorite Lyrics Here.</h2>
        <p className="text-gray-600 dark:text-gray-300">Just enter a song title above to get started.</p>
    </div>
);


export default function App() {
    const [songTitle, setSongTitle] = useState('');
    const [language, setLanguage] = useState('English');
    const [songDetails, setSongDetails] = useState<SongDetails | null>(null);
    const [sources, setSources] = useState<Source[]>([]);
    const [similarSongs, setSimilarSongs] = useState<string[]>([]);
    const [albumSongs, setAlbumSongs] = useState<string[]>([]);
    const [history, setHistory] = useState<HistoryEntry[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [theme, setTheme] = useState(() => localStorage.getItem(THEME_KEY) || 'light');
    const [isFromCache, setIsFromCache] = useState(false);

    useEffect(() => {
        const root = window.document.documentElement;
        if (theme === 'dark') {
            root.classList.add('dark');
        } else {
            root.classList.remove('dark');
        }
        localStorage.setItem(THEME_KEY, theme);
    }, [theme]);

    const toggleTheme = () => {
        setTheme(prevTheme => prevTheme === 'light' ? 'dark' : 'light');
    };

    useEffect(() => {
        try {
            const storedHistory = localStorage.getItem(HISTORY_KEY);
            if (storedHistory) {
                setHistory(JSON.parse(storedHistory));
            }
        } catch (error) {
            console.error("Failed to load history from localStorage", error);
            localStorage.removeItem(HISTORY_KEY);
        }
    }, []);

    useEffect(() => {
        try {
            localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
        } catch (error) {
            console.error("Failed to save history to localStorage", error);
        }
    }, [history]);

    const performSearch = useCallback(async (searchTitle: string, searchLanguage: string) => {
        if (!searchTitle.trim()) {
            setError("Please enter a song title.");
            return;
        }

        setIsLoading(true);
        setError(null);
        setSongDetails(null);
        setSources([]);
        setSimilarSongs([]);
        setAlbumSongs([]);
        setIsFromCache(false);

        const cacheKey = `${CACHE_PREFIX}${searchTitle.toLowerCase()}-${searchLanguage.toLowerCase()}`;
        
        // --- OFFLINE FIRST LOGIC ---
        if (!navigator.onLine) {
            try {
                const cachedData = localStorage.getItem(cacheKey);
                if (cachedData) {
                    const { details, sources, similarSongs: cachedSimilar, albumSongs: cachedAlbum } = JSON.parse(cachedData);
                    setSongDetails(details);
                    setSources(sources);
                    setSimilarSongs(cachedSimilar || []);
                    setAlbumSongs(cachedAlbum || []);
                    setIsFromCache(true);
                } else {
                    setError("You are offline. This song has not been saved for offline access.");
                }
            } catch (e) {
                setError("You are offline and could not load the saved data for this song.");
            } finally {
                setIsLoading(false);
            }
            return;
        }
        
        try {
            // Step 1: Get primary song details
            const { details, sources } = await getSongLyrics(searchTitle, searchLanguage);
            setSongDetails(details);
            setSources(sources);

            // Step 2: Get enhanced suggestions in parallel for better performance
            let fetchedSimilarSongs: string[] = [];
            let fetchedAlbumSongs: string[] = [];

            const similarSongsPromise = (details.songName && details.singers?.[0]?.name && details.singers[0].name !== 'N/A')
                ? getSimilarSongs(details.songName, details.singers[0].name)
                : Promise.resolve([]);

            const albumSongsPromise = (details.filmName && details.filmName !== 'N/A')
                ? getAlbumSongs(details.filmName)
                : Promise.resolve([]);

            // Wait for both suggestion fetches to complete
            const [similarResults, albumResults] = await Promise.allSettled([
                similarSongsPromise,
                albumSongsPromise
            ]);

            if (similarResults.status === 'fulfilled') {
                fetchedSimilarSongs = similarResults.value;
                setSimilarSongs(fetchedSimilarSongs);
            } else {
                console.error("Could not fetch similar songs, continuing without them.", similarResults.reason);
            }

            if (albumResults.status === 'fulfilled') {
                // Filter out the current song from the album suggestions for a cleaner UX
                fetchedAlbumSongs = albumResults.value.filter(
                    song => song.toLowerCase().trim() !== details.songName.toLowerCase().trim()
                );
                setAlbumSongs(fetchedAlbumSongs);
            } else {
                console.error("Could not fetch album songs, continuing without them.", albumResults.reason);
            }

            // Save successful, fully-enhanced results to localStorage for offline use
            try {
                localStorage.setItem(cacheKey, JSON.stringify({ details, sources, similarSongs: fetchedSimilarSongs, albumSongs: fetchedAlbumSongs }));
            } catch (cacheError) {
                console.error("Could not save song details to cache:", cacheError);
            }

            setHistory(prevHistory => {
                const newEntry = { songTitle: searchTitle, language: searchLanguage };
                const filteredHistory = prevHistory.filter(
                    item => !(item.songTitle.toLowerCase() === searchTitle.toLowerCase() && item.language === searchLanguage)
                );
                return [newEntry, ...filteredHistory].slice(0, MAX_HISTORY_SIZE);
            });

        } catch (e: any) {
            setError(e.message || "An unknown error occurred. Please try again...");
        } finally {
            setIsLoading(false);
        }
    }, []);

    const handleFormSubmit = () => {
        performSearch(songTitle, language);
    };

    const handleHistoryClick = (entry: HistoryEntry) => {
        setSongTitle(entry.songTitle);
        setLanguage(entry.language);
        performSearch(entry.songTitle, entry.language);
    };

    const handleSuggestionClick = (suggestedTitle: string) => {
        setSongTitle(suggestedTitle);
        performSearch(suggestedTitle, language);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleClearHistory = () => {
        setHistory([]);
    };

    const formatDetails = (details: SongDetails, isTranslation: boolean) => {
        const filmInfo = (details.filmReleaseYear && details.filmReleaseYear !== 'N/A')
            ? `${details.filmName} (${details.filmReleaseYear})`
            : details.filmName;

        const singers = details.singers && details.singers.length > 0
            ? details.singers.map(s => s.name).join(', ')
            : 'N/A';

        const detailsBlock = [
            `Singers: ${singers}`,
            `Composer: ${details.composer?.name || 'N/A'}`,
            `Lyricist: ${details.lyricist?.name || 'N/A'}`
        ].filter(Boolean).join('\n');

        return `Song: ${details.songName}
Film/Album: ${filmInfo}
Language: ${isTranslation ? language : details.originalLanguage}
--------------------
${detailsBlock}
--------------------

${isTranslation ? details.translatedLyrics : details.originalLyrics}
`;
    };

    const featuredPeople = useMemo(() => {
        if (!songDetails) return [];
        const people: PersonWithRole[] = [];

        songDetails.singers?.forEach(singer => {
            if (singer.name && singer.name !== 'N/A') people.push({ ...singer, role: 'Singer' });
        });
        if (songDetails.maleActor && songDetails.maleActor.name !== 'N/A') people.push({ ...songDetails.maleActor, role: 'Actor' });
        if (songDetails.femaleActor && songDetails.femaleActor.name !== 'N/A') people.push({ ...songDetails.femaleActor, role: 'Actress' });
        if (songDetails.composer && songDetails.composer.name !== 'N/A') people.push({ ...songDetails.composer, role: 'Composer' });
        if (songDetails.lyricist && songDetails.lyricist.name !== 'N/A') people.push({ ...songDetails.lyricist, role: 'Lyricist' });

        return people;
    }, [songDetails]);

    const dynamicLanguages = useMemo(() => {
        const orderedLangs = new Set<string>();
        orderedLangs.add(language);
        if (songDetails?.originalLanguage && songDetails.originalLanguage !== language) {
            orderedLangs.add(songDetails.originalLanguage);
        }
        LANGUAGES.forEach(lang => orderedLangs.add(lang.name));
        return Array.from(orderedLangs);
    }, [language, songDetails]);

    return (
        <div className="min-h-screen overflow-x-hidden bg-gray-100 dark:bg-gray-900 text-gray-800 dark:text-white flex flex-col items-center p-4 sm:p-6 lg:p-8 transition-colors duration-300">
            <div className="w-full max-w-6xl mx-auto flex flex-col flex-grow pb-16">
                <header className="text-center mb-6">
                    <h1 className="text-4xl sm:text-5xl font-bold text-gray-800 dark:text-gray-100">
                        Samrat Lyrics Finder
                    </h1>
                    <p className="text-gray-500 dark:text-gray-400 mt-2">Get lyrics, translations, and song details in seconds.</p>
                </header>

                <div className="w-full flex justify-end mb-4">
                    <ThemeToggle theme={theme} toggleTheme={toggleTheme} />
                </div>
                <main className="flex-grow">
                    <div className={`${cardStyles} space-y-4`}>
                        <div className="flex flex-col sm:flex-row gap-4 items-center">
                            <div className="relative flex-grow w-full">
                                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-300">
                                    <SearchIcon />
                                </span>
                                <input
                                    type="text"
                                    value={songTitle}
                                    onChange={(e) => setSongTitle(e.target.value)}
                                    placeholder="Search for a song..."
                                    className="w-full bg-white/30 dark:bg-gray-700/50 text-gray-800 dark:text-white pl-10 pr-4 py-3 rounded-md border border-white/20 dark:border-gray-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all duration-300"
                                    onKeyDown={(e) => e.key === 'Enter' && handleFormSubmit()}
                                />
                            </div>
                             <select
                                value={language}
                                onChange={(e) => setLanguage(e.target.value)}
                                className="w-full sm:w-auto bg-white/30 dark:bg-gray-700/50 text-gray-800 dark:text-white px-4 py-3 rounded-md border border-white/20 dark:border-gray-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all duration-300 appearance-none"
                                aria-label="Select translation language"
                            >
                                {dynamicLanguages.map((langName) => (
                                    <option key={langName} value={langName}>{langName}</option>
                                ))}
                            </select>
                        </div>
                        <button
                            onClick={handleFormSubmit}
                            disabled={isLoading}
                            className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-800 disabled:cursor-not-allowed text-white font-bold py-3 px-4 rounded-md transition-all duration-300 flex items-center justify-center shadow-lg"
                        >
                            {isLoading ? 'Searching...' : 'Get Lyrics'}
                        </button>
                    </div>

                    <div className="mt-8">
                        {isLoading && <Loader />}
                        {error && <div className="bg-red-100/50 dark:bg-red-900/30 backdrop-blur-md border border-red-400/50 text-red-700 dark:text-red-200 p-4 rounded-xl text-center">{error}</div>}
                        
                        {isFromCache && songDetails && (
                            <div className="bg-blue-100/30 dark:bg-blue-900/20 backdrop-blur-md border border-blue-400/30 text-blue-800 dark:text-blue-200 p-4 rounded-xl shadow-lg flex items-center justify-center gap-4 mb-6">
                                <CloudOfflineIcon />
                                <span>Displaying cached offline results.</span>
                            </div>
                        )}

                        {!isLoading && !error && !songDetails && <InitialStateMessage />}

                        {songDetails && (
                             <div className="animate-fade-in space-y-6">
                                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                                    <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-6">
                                        <LyricsCard
                                            title={`Original Lyrics (${songDetails.originalLanguage})`}
                                            content={formatDetails(songDetails, false)}
                                        />
                                        <LyricsCard
                                            title={`Translation (${language})`}
                                            content={formatDetails(songDetails, true)}
                                        />
                                    </div>
                                    <div className="space-y-6">
                                        <PeopleCard people={featuredPeople} />
                                    </div>
                                </div>
                                <SuggestionsCard
                                    filmName={songDetails.filmName}
                                    albumSuggestions={albumSongs}
                                    similarSuggestions={similarSongs}
                                    onSuggestionClick={handleSuggestionClick}
                                />
                                <SourcesCard sources={sources} />
                            </div>
                        )}
                    </div>
                    
                    <HistoryCard
                        history={history}
                        onHistoryClick={handleHistoryClick}
                        onClearHistory={handleClearHistory}
                    />
                </main>
                <style>{`
                    .dark .custom-scrollbar::-webkit-scrollbar-track {
                        background: rgba(0,0,0,0.1);
                    }
                    .custom-scrollbar::-webkit-scrollbar-track {
                        background: rgba(0,0,0,0.05);
                    }
                    .custom-scrollbar::-webkit-scrollbar {
                        width: 8px;
                    }
                    .custom-scrollbar::-webkit-scrollbar-thumb {
                        background: #4f46e5;
                        border-radius: 4px;
                    }
                    .custom-scrollbar::-webkit-scrollbar-thumb:hover {
                        background: #4338ca;
                    }
                    @keyframes fade-in {
                        from { opacity: 0; transform: translateY(10px); }
                        to { opacity: 1; transform: translateY(0); }
                    }
                    .animate-fade-in {
                        animation: fade-in 0.5s ease-out forwards;
                    }
                    .dark select {
                        background-image: url('data:image/svg+xml;charset=US-ASCII,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22292.4%22%20height%3D%22292.4%22%3E%3Cpath%20fill%3D%22%239CA3AF%22%20d%3D%22M287%2069.4a17.6%2017.6%200%200%200-13-5.4H18.4c-5%200-9.3%201.8-13%205.4A17.6%2017.6%200%200%200%200%2082.2c0%205%201.8%209.3%205.4%2013l128%20127.9c3.6%203.6%207.8%205.4%2013%205.4s9.4-1.8%2013-5.4L287%2095.2c3.6-3.6%205.4-7.8%205.4-13%200-5-1.8-9.3-5.4-13z%22%2F%3E%3C%2Fsvg%3E');
                    }
                    select {
                        background-image: url('data:image/svg+xml;charset=US-ASCII,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22292.4%22%20height%3D%22292.4%22%3E%3Cpath%20fill%3D%22%236B7280%22%20d%3D%22M287%2069.4a17.6%2017.6%200%200%200-13-5.4H18.4c-5%200-9.3%201.8-13%205.4A17.6%2017.6%200%200%200%200%2082.2c0%205%201.8%209.3%205.4%2013l128%20127.9c3.6%203.6%207.8%205.4%2013%205.4s9.4-1.8%2013-5.4L287%2095.2c3.6-3.6%205.4-7.8%205.4-13%200-5-1.8-9.3-5.4-13z%22%2F%3E%3C%2Fsvg%3E');
                        background-repeat: no-repeat;
                        background-position: right 1rem center;
                        background-size: .65em auto;
                        padding-right: 2.5rem;
                    }
                `}
                </style>
            </div>
            <footer className="fixed bottom-0 left-0 right-0 bg-slate-900 text-white text-center py-4 text-sm z-10 border-t border-slate-700">
                <p>
                    Developed by Aditya Dev Supakar &copy; {new Date().getFullYear()}.
                    <a href="#" target="" rel="noopener noreferrer" className="underline hover:text-indigo-300 transition-colors">
                    </a>
                </p>
            </footer>
        </div>
    );
}