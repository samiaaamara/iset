import { Injectable } from '@angular/core';
import { HttpInterceptor, HttpRequest, HttpHandler, HttpEvent, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

@Injectable()
export class ErrorInterceptor implements HttpInterceptor {
  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    return next.handle(req).pipe(
      catchError((error: HttpErrorResponse) => {
        // Gérer les erreurs 401 (Non autorisé)
        if (error.status === 401) {
          // Déconnecter l'utilisateur et rediriger vers la page de login
          this.authService.logout();
          this.router.navigate(['/auth/login'], {
            queryParams: { returnUrl: this.router.url }
          });
        }

        // Gérer les erreurs 403 (Interdit)
        if (error.status === 403) {
          console.error('Accès interdit:', error.message);
        }

        // Retourner l'erreur pour que les composants puissent la gérer
        return throwError(() => error);
      })
    );
  }
}
