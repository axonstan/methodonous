'use client';

import Link from 'next/link';
import { useWorld } from '@/world/WorldContext';

export function TopicLink({ href, ...props }: React.ComponentProps<'a'>) {
  const { query } = useWorld();
  return <Link href={href + query} prefetch={false} {...props} />;
}
