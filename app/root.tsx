import { Links, type LinksFunction, Meta, Outlet, Scripts, ScrollRestoration } from 'react-router';
import { LanguageProvider } from '../src/features/Language';
import stylesheet from './styles.css?url';

export const links: LinksFunction = () => [
    {rel: 'stylesheet', href: stylesheet},
];

export function Layout({children}: { readonly children: React.ReactNode }) {
    return (
        <html lang="en">
        <head>
            <meta charSet="utf-8"/>
            <meta name="viewport" content="width=device-width, initial-scale=1"/>
            <Meta/>
            <Links/>
        </head>
        <body>
        {children}
        <ScrollRestoration/>
        <Scripts/>
        </body>
        </html>
    );
}

export default function Root() {
    return <LanguageProvider><Outlet/></LanguageProvider>;
}
