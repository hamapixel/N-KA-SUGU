import {describe,it,expect} from 'vitest';
import {normalizePrefill} from './prefill';
import {statusLabels,units,blankRequest} from './requestApi';

describe('request defaults',()=>{
  it('preserves a valid category and trims the title',()=>expect(normalizePrefill({title:'  Brouette  ',category:'tools',start:true})).toEqual({title:'Brouette',category:'tools',start:true}));
  it('rejects malformed prefill',()=>expect(normalizePrefill({title:42,category:'other',start:'yes'})).toEqual({title:'',category:'',start:false}));
  it('limits the title to 160 characters',()=>expect(normalizePrefill({title:'x'.repeat(200)}).title).toHaveLength(160));
  it('defines a default unit and all statuses',()=>{expect(units[blankRequest.unit]).toBe('Pièce(s)');expect(Object.keys(statusLabels)).toHaveLength(4);});
});
