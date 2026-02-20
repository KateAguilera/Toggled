declare module 'https://esm.sh/@supabase/supabase-js@2' {
  export * from '@supabase/supabase-js';
}

declare module 'npm:cheerio@1.0.0-rc.12' {
  export type LoadResult = {
    (selector: string): any;
    root: () => LoadResult;
    html: (selector?: string | any) => string;
    text: (selector?: string | any) => string;
  };

  export function load(
    data: string | Buffer,
    options?: Record<string, unknown>
  ): LoadResult;
}



