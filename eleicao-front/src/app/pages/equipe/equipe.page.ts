import { Component } from '@angular/core';

@Component({
  selector: 'app-equipe',
  templateUrl: './equipe.page.html',
  styleUrl: './equipe.page.scss',
  standalone: false,
})
export class EquipePage {
  readonly integrantes = ['Anna Paula', 'Leonardo', 'Rhuan', 'Gabriel', 'Pedro'];
}
