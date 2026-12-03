<?php

use CodeIgniter\CLI\CLI;

CLI::error('Error: ' . ($message ?? 'An unexpected error occurred.'));
