import {describe,it,expect} from 'vitest';
import {parsePrice,fcfa,offerLabels} from './offerApi';
describe('FCFA offers',()=>{
  it('parses whole positive prices',()=>expect(parsePrice('8500')).toBe(8500));
  it('rejects invalid prices',()=>{for(const value of ['0','-1','1.5','1e3','1000000001',''])expect(parsePrice(value)).toBeNull();});
  it('formats FCFA',()=>expect(fcfa(8500)).toMatch(/8.*500 FCFA/));
  it('defines all five offer states',()=>expect(Object.keys(offerLabels)).toHaveLength(5));
});
