import { useEffect, useState } from 'react';
import { CircleCheck, CircleX, TriangleAlert } from 'lucide-react';

import { LauncherBuildMetrics, LauncherBuildRequirements } from '@/shared/api/contracts';
import { Button } from '@/shared/ui/button';
import {
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/ui/table';

type Metric = Exclude<keyof LauncherBuildMetrics, 'totalMemoryBytes'>;
const resources: Metric[] = [
  'cpuCores',
  'availableMemoryBytes',
  'freeDiskBytes',
  'nugetFreeDiskBytes',
];

function format(value: number, metric: Metric) {
  const cpu = metric === 'cpuCores';
  const amount = cpu ? value : value / 1024 ** 3;
  return amount.toLocaleString('ru-RU', { maximumFractionDigits: 2 }) + (cpu ? ' vCPU' : ' ГиБ');
}

export function BuildWarning({
  requirements: { metrics, thresholds, reasons },
  onContinue,
}: {
  requirements: LauncherBuildRequirements;
  onContinue: () => void;
}) {
  const [seconds, setSeconds] = useState(8);
  useEffect(() => {
    const deadline = performance.now() + 8000;
    const timer = window.setInterval(() => {
      const left = Math.max(0, Math.ceil((deadline - performance.now()) / 1000));
      setSeconds(left);
      if (!left) window.clearInterval(timer);
    }, 250);
    return () => window.clearInterval(timer);
  }, []);

  const labels: Record<Metric, string> = {
    cpuCores: 'Процессор',
    availableMemoryBytes: 'Доступно ОЗУ',
    freeDiskBytes: thresholds.nugetFreeDiskBytes == null ? 'Свободно на диске' : 'Диск для GML',
    nugetFreeDiskBytes: 'Диск для зависимостей',
  };

  return (
    <DialogContent className="max-h-[90dvh] w-[calc(100%-1rem)] max-w-xl overflow-y-auto rounded-lg p-3 sm:p-6">
      <DialogHeader className="space-y-3 text-left">
        <DialogTitle className="flex items-start gap-2 pr-6 leading-snug sm:text-xl">
          <TriangleAlert
            className="mt-0.5 shrink-0 text-amber-600 dark:text-amber-400"
            aria-hidden
          />
          Недостаточно ресурсов для сборки лаунчера
        </DialogTitle>
        <DialogDescription>
          Во время сборки сервер может замедлиться, панель может стать временно недоступной, а
          сборка может завершиться с ошибкой.
        </DialogDescription>
      </DialogHeader>
      <div className="min-w-0 overflow-hidden rounded-md border">
        <Table className="text-xs sm:text-sm [&_td]:px-1.5 [&_td]:py-3 [&_th]:px-1.5 sm:[&_td]:px-4 sm:[&_th]:px-4">
          <TableHeader className="bg-muted/50">
            <TableRow>
              <TableHead>Ресурс</TableHead>
              <TableHead>Сейчас</TableHead>
              <TableHead className="text-right">Рекомендуется</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {resources.map((key) => {
              const current = metrics[key];
              const threshold = thresholds[key];
              if (current == null || threshold == null) return null;
              const low = reasons.includes(key);
              const actual = format(current, key);
              const recommended = format(threshold, key);
              const upperBound =
                key === 'availableMemoryBytes' && metrics.availableMemoryIsUpperBound;
              let display = actual;
              if (low && actual === recommended) display = `< ${recommended}`;
              else if (upperBound) display = `≤ ${actual}`;
              const Icon = low ? CircleX : CircleCheck;
              return (
                <TableRow key={key}>
                  <TableCell>{labels[key]}</TableCell>
                  <TableCell
                    className={
                      low ? 'text-red-700 dark:text-red-400' : 'text-green-700 dark:text-green-400'
                    }
                  >
                    <span className="flex items-center gap-1 whitespace-nowrap font-medium">
                      <Icon size={16} aria-hidden />
                      <span className="sr-only">{low ? 'Недостаточно' : 'Достаточно'}</span>
                      {display}
                    </span>
                  </TableCell>
                  <TableCell className="text-right">{recommended}</TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
      <p className="text-sm">
        Рекомендуем увеличить ресурсы сервера или{' '}
        <a
          href="https://wiki.recloud.tech/docs/launcher/build/from-source/"
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-primary underline underline-offset-4 hover:opacity-80"
        >
          собрать лаунчер вручную
        </a>{' '}
        на своём компьютере.
      </p>
      <DialogFooter className="gap-2 sm:gap-0">
        <DialogClose asChild>
          <Button variant="outline">Закрыть</Button>
        </DialogClose>
        <Button disabled={seconds > 0} onClick={onContinue}>
          {seconds ? `Продолжить (${seconds} с)` : 'Продолжить'}
        </Button>
      </DialogFooter>
    </DialogContent>
  );
}
