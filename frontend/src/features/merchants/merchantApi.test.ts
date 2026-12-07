import {describe,it,expect} from 'vitest';
import {assetUrl,blankShop,labels} from './merchantApi';

describe('merchant data',()=>{
  it('keeps files on a private same-origin route',()=>expect(assetUrl(12,'document')).toBe('/api/v1/merchants/assets/12/document/'));
  it('starts a new shop without fabricated documents',()=>expect(blankShop.document_type).toBe(''));
  it('labels all review states',()=>expect(Object.keys(labels).sort()).toEqual(['approved','draft','pending','rejected','suspended']));
});
