<?php

use CodeIgniter\CLI\CLI;

CLI::error('404 Not Found: ' . ($message ?? 'The requested route was not found.'));
