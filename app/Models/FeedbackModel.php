<?php

namespace App\Models;

use CodeIgniter\Model;

class FeedbackModel extends Model
{
    protected $table = 'feedbacks';
    protected $primaryKey = 'id';
    protected $useAutoIncrement = false;
    protected $returnType = 'array';
    protected $allowedFields = [
        'id',
        'referralId',
        'referenceNumber',
        'ofwName',
        'satisfactionRating',
        'overallRating',
        'whatTheyAppreciated',
        'whatCanBeImproved',
        'comments',
        'suggestions',
        'dateSubmitted',
        'created_at',
        'updated_at',
    ];

    protected $validationRules = [
        'referenceNumber'    => 'required',
        'satisfactionRating' => 'required|numeric|greater_than_equal_to[1]|less_than_equal_to[5]',
    ];

    /**
     * Map numeric score 1-5 to descriptive text
     */
    public static function ratingToText(int $rating): string
    {
        return match($rating) {
            5 => 'Outstanding',
            4 => 'Very Satisfactory',
            3 => 'Satisfactory',
            2 => 'Fair',
            default => 'Poor',
        };
    }
}
