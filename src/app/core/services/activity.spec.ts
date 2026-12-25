import { describe, expect, it, vi } from 'vitest';
import { ActivityService } from './activity.service';
import { ToastController } from '@ionic/angular';
import { I18nService } from '../i18n/i18n.service';

function harness() {
  const present = vi.fn().mockResolvedValue(undefined);
  const create = vi.fn().mockResolvedValue({present});
  const service = new ActivityService({create} as unknown as ToastController,{t:(key:string)=>key} as I18nService);
  return {service,create};
}

describe('central activity status', () => {
  it('keeps the previous task visible until every concurrent task is finished', () => {
    const {service} = harness();
    const first = service.start('Reading');
    const second = service.start('Import');
    second.update('Import',2,5);
    expect(service.active$.value).toEqual({label:'Import',current:2,total:5});
    second.finish();
    expect(service.active$.value?.label).toBe('Reading');
    first.finish();
    expect(service.active$.value).toBeNull();
  });
  it('completes a pull even when loading fails, then shows an error', async () => {
    const {service,create} = harness();
    const complete = vi.fn().mockResolvedValue(undefined);
    await service.refresh({target:{complete}},async()=>{throw new Error('offline');});
    expect(complete).toHaveBeenCalledOnce();
    expect(service.active$.value).toBeNull();
    expect(create).toHaveBeenCalledWith(expect.objectContaining({color:'danger'}));
  });
});
