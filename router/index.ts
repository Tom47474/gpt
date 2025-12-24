

export type LinkItem = {
    name: string;
    type?: 'link' | 'lang' | 'outLink';
    href: string;
    key?: string;
    target?: string;
}