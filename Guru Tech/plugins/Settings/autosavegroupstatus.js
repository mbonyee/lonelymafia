import { createGroupStatusSettingCommand } from '../../lib/groupStatusSettingCommand.js';

export default createGroupStatusSettingCommand(
    'autosavegroupstatus',
    'Auto-Save Group Status',
    'Incoming group statuses will be copied to the configured owner DM.',
    { requiresOwnerNumber: true }
);
