import { createGroupStatusSettingCommand } from '../../lib/groupStatusSettingCommand.js';

export default createGroupStatusSettingCommand(
    'autoviewgroupstatus',
    'Auto-View Group Status',
    'Incoming group status posts will be marked as viewed.'
);
