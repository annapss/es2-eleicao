import { NgModule, inject, provideAppInitializer } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { RouteReuseStrategy } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';

import { IonicModule, IonicRouteStrategy } from '@ionic/angular/lazy';

import { AppComponent } from './app.component';
import { AppRoutingModule } from './app-routing.module';
import { AuthService } from './services/auth.service';
import { authInterceptor } from './interceptors/auth.interceptor';
import { erroInterceptor } from './interceptors/erro.interceptor';

@NgModule({
  declarations: [AppComponent],
  imports: [BrowserModule, IonicModule.forRoot(), AppRoutingModule],
  providers: [
    { provide: RouteReuseStrategy, useClass: IonicRouteStrategy },
    // Toda requisição passa pelos interceptors: primeiro o token, depois o tratamento de erros.
    provideHttpClient(withInterceptors([authInterceptor, erroInterceptor])),
    // Recupera a sessão salva antes da primeira tela, para quem já está logado não cair no login.
    provideAppInitializer(() => inject(AuthService).carregarSessao()),
  ],
  bootstrap: [AppComponent],
})
export class AppModule {}
