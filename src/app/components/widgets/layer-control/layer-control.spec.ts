import { ComponentFixture, TestBed } from '@angular/core/testing';

import { LayerControl } from './layer-control';

describe('LayerControl', () => {
  let component: LayerControl;
  let fixture: ComponentFixture<LayerControl>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LayerControl],
    }).compileComponents();

    fixture = TestBed.createComponent(LayerControl);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
