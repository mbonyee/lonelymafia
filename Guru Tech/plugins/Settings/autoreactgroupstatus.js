import { createGroupStatusSettingCommand } from '../../lib/groupStatusSettingCommand.js';

export default createGroupStatusSettingCommand(
    'autoreactgroupstatus',
    'Auto-React Group Status',
    'Incoming group status posts will receive the configured status reaction.'
);
