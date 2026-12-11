import React from 'react';

// Browsers (especially iOS) often report "offline" while the connection works,
// so no banner is shown. Features that need internet simply try and report errors.
export const OfflineIndicator: React.FC = () => null;
