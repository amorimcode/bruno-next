import { useRouter } from 'next/router';

import Container from '../components/Container';
import Scheduler from '../components/Scheduler';
import { PageHeader } from '../components/ui';
import ui from '../lib/i18n';
import { pickLocale } from '../lib/types';

export default function Schedule() {
  const locale = pickLocale(useRouter().locale);
  const schedule = ui.schedule;

  return (
    <Container
      title={schedule.metaTitle[locale]}
      description={schedule.lede[locale]}
    >
      <PageHeader
        title={`${schedule.titleA[locale]} ${schedule.titleEm[locale]}${schedule.titleB[locale]}`}
        lede={schedule.lede[locale]}
      >
        <p className="text-[14px] text-muted">{schedule.window[locale]}</p>
      </PageHeader>

      <Scheduler />
    </Container>
  );
}
