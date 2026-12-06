import { Injectable, inject, signal } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';

export type SupportedLang = 'el' | 'en';

@Injectable({ providedIn: 'root' })
export class I18nService {
  private readonly http = inject(HttpClient);
  private readonly document = inject(DOCUMENT);

  private readonly dictionaries = signal<Record<string, Record<string, unknown>>>({});
  readonly lang = signal<SupportedLang>(this.readInitialLang());

  async init(): Promise<void> {
    await this.setLanguage(this.lang());
  }

  async setLanguage(nextLang: SupportedLang): Promise<void> {
    const currentDicts = this.dictionaries();
    if (!currentDicts[nextLang]) {
      const loaded = await firstValueFrom(
        this.http.get<Record<string, unknown>>(`/i18n/${nextLang}.json`)
      );
      this.dictionaries.update(prev => ({ ...prev, [nextLang]: loaded }));
    }

    this.lang.set(nextLang);
    localStorage.setItem('ventema_lang', nextLang);
    this.document.documentElement.lang = nextLang;
  }

  translate(key: string): string {
    const activeDict = this.dictionaries()[this.lang()];
    if (!activeDict) {
      return key;
    }

    const value = key.split('.').reduce<unknown>((acc, part) => {
      if (acc && typeof acc === 'object' && part in (acc as Record<string, unknown>)) {
        return (acc as Record<string, unknown>)[part];
      }
      return undefined;
    }, activeDict);

    return typeof value === 'string' ? value : key;
  }

  private readInitialLang(): SupportedLang {
    const saved = localStorage.getItem('ventema_lang');
    return saved === 'en' ? 'en' : 'el';
  }
}
