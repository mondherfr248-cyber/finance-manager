import java.util.*;

public class PascalTriangle {
    // Function to generate Pascal's triangle up to n rows
    public static void printPascalTriangle(int n) {
        for (int row = 0; row < n; row++) {
            // Print spaces for alignment
            for (int k = 0; k < n - row - 1; k++) {
                System.out.print(" ");
            }
            
            // Calculate and print values in current row
            int value = 1;
            System.out.print(value);
            
            for (int col = 1; col <= row; col++) {
                value = value * (row - col + 1) / col;
                System.out.print(" " + value);
            }
            
            System.out.println();
        }
    }
    
    public static void main(String[] args) {
        Scanner scanner = new Scanner(System.in);
        System.out.print("Enter the number of rows for Pascal's triangle: ");
        int n = scanner.nextInt();
        scanner.close();
        
        if (n <= 0) {
            System.out.println("Please enter a positive number.");
            return;
        }
        
        printPascalTriangle(n);
    }
}

