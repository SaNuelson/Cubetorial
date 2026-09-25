import { createContext, type ReactNode, useContext, useEffect, useState } from 'react';
import { guideCatalog } from './guides/guideCatalog';

const LanguageContext = createContext<{ language: string; setLanguage: (value: string) => void }>({
    language: 'en',
    setLanguage: () => {
    },
});

export function LanguageProvider({children}: { children: ReactNode }) {
    const [language, update] = useState('en');
    useEffect(() => {
        try {
            update(localStorage.getItem('cubetorial.language') || 'en');
        } catch { /* Storage can be unavailable in private contexts. */
        }
    }, []);

    function setLanguage(value: string) {
        update(value);
        try {
            localStorage.setItem('cubetorial.language', value);
        } catch { /* Keep this session usable without storage. */
        }
    }

    return <LanguageContext.Provider value={{language, setLanguage}}>{children}</LanguageContext.Provider>;
}

export const useLanguage = () => useContext(LanguageContext);

export function LanguageSelect() {
    const {language, setLanguage} = useLanguage();
    const languages = [...new Set(['en', ...guideCatalog.map((guide) => guide.language), language])];
    return <select aria-label="Guide language" value={language}
                   onChange={(event) => setLanguage(event.target.value)}>{languages.map((value) => <option key={value}
                                                                                                           value={value}>{value === 'en' ? 'English' : value}</option>)}</select>;
}
