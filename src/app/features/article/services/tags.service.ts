import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { HttpClient, httpResource } from '@angular/common/http';

@Injectable({ providedIn: 'root' })
export class TagsService {
  private readonly http = inject(HttpClient);

  getAll(): Observable<string[]> {
    return this.http.get<{ tags: string[] }>('/tags').pipe(map(data => data.tags));
  }

  /** Must be called in an injection context; the request is tied to the caller's lifecycle. */
  getAllResource() {
    return httpResource(() => '/tags', { parse: data => (data as { tags: string[] }).tags });
  }
}
