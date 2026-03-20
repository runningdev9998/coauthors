import React from 'react';
import {
  TranscribeIcon,
  SummarizeIcon,
  ActionItemsIcon,
  BugReportIcon,
  ShareIcon,
} from './icons/actionIcons';

/**
 * Action configuration
 * Defines all available actions with their labels and icons
 */
export const ACTIONS = [
  {
    id: 'transcribe',
    label: 'Transcribe',
    icon: React.createElement(TranscribeIcon),
  },
  {
    id: 'summarize',
    label: 'Summarize',
    icon: React.createElement(SummarizeIcon),
  },
  {
    id: 'extract_action_items',
    label: 'Action items',
    icon: React.createElement(ActionItemsIcon),
  },
  {
    id: 'share',
    label: 'Share',
    icon: React.createElement(ShareIcon),
  },
] as const;
