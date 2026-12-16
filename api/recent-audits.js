
import {

  recentAudits

} from '../lib/audit-store.js';

export default async function handler(

  req,

  res

) {

  res.setHeader(

    'Cache-Control',

    'no-store'

  );

  if (req.method !== 'GET') {

    return res.status(405).json({

      error: 'GET required'

    });

  }

  try {

    return res.status(200).json({

      sites: await recentAudits()

    });

  } catch {

    return res.status(503).json({

      error: 'Recent audits unavailable'

    });

  }

}
