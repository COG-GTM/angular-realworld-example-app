import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams, httpResource } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { ArticleListConfig } from '../models/article-list-config.model';
import { Article } from '../models/article.model';

@Injectable({ providedIn: 'root' })
export class ArticlesService {
  private readonly http = inject(HttpClient);

  query(config: ArticleListConfig): Observable<{ articles: Article[]; articlesCount: number }> {
    // Convert any filters over to Angular's URLSearchParams
    let params = new HttpParams();

    Object.keys(config.filters).forEach(key => {
      // @ts-ignore
      params = params.set(key, config.filters[key]);
    });

    return this.http.get<{ articles: Article[]; articlesCount: number }>(
      '/articles' + (config.type === 'feed' ? '/feed' : ''),
      { params },
    );
  }

  queryResource(request: () => { config: ArticleListConfig; limit: number; page: number } | undefined) {
    return httpResource<{ articles: Article[]; articlesCount: number }>(() => {
      const value = request();
      if (!value) return undefined;
      const { config, limit, page } = value;
      const params: Record<string, string | number> = {};
      for (const [key, filter] of Object.entries(config.filters)) {
        if (filter !== undefined) params[key] = filter;
      }
      if (limit) {
        params['limit'] = limit;
        params['offset'] = limit * (page - 1);
      }
      return { url: '/articles' + (config.type === 'feed' ? '/feed' : ''), params };
    });
  }

  getResource(slug: () => string | undefined) {
    return httpResource(
      () => {
        const value = slug();
        return value ? `/articles/${value}` : undefined;
      },
      { parse: data => (data as { article: Article }).article },
    );
  }

  get(slug: string): Observable<Article> {
    return this.http.get<{ article: Article }>(`/articles/${slug}`).pipe(map(data => data.article));
  }

  delete(slug: string): Observable<void> {
    return this.http.delete<void>(`/articles/${slug}`);
  }

  create(article: Partial<Article>): Observable<Article> {
    return this.http.post<{ article: Article }>('/articles/', { article: article }).pipe(map(data => data.article));
  }

  update(article: Partial<Article>): Observable<Article> {
    return this.http
      .put<{ article: Article }>(`/articles/${article.slug}`, {
        article: article,
      })
      .pipe(map(data => data.article));
  }

  favorite(slug: string): Observable<Article> {
    return this.http.post<{ article: Article }>(`/articles/${slug}/favorite`, {}).pipe(map(data => data.article));
  }

  unfavorite(slug: string): Observable<void> {
    return this.http.delete<void>(`/articles/${slug}/favorite`);
  }
}
